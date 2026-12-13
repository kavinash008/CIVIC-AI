import {
  AttachmentRepository,
  ComplaintAttachmentRecord,
  ComplaintPriority,
  ComplaintRecord,
  ComplaintRepository,
  ComplaintStatusHistoryRecord,
  DatabaseError,
  DatabaseManager,
  SQLiteAdapter,
  SyncQueueRecord,
  SyncQueueRepository,
  databaseManager,
} from '../db';
import { AttachmentStorageService } from '../storage/attachmentStorage';
import { CivicIssue, PriorityLevel } from '../types';

export interface LocalComplaintSubmissionInput {
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  latitude: number;
  longitude: number;
  address: string;
  citizenId?: string | null;
  imageDataUrlOrBase64?: string;
  imageMimeType?: string;
}

export interface LocalComplaintSubmissionResult {
  complaint: ComplaintRecord;
  attachments: ComplaintAttachmentRecord[];
  history: ComplaintStatusHistoryRecord[];
  confirmationMessage: string;
}

export interface LocalComplaintDetails {
  complaint: ComplaintRecord;
  attachments: Array<{
    record: ComplaintAttachmentRecord;
    base64Data: string | null;
    fileMissing: boolean;
    error?: string;
  }>;
  history: ComplaintStatusHistoryRecord[];
  pendingSync: SyncQueueRecord | null;
}

export interface SyncTransportResult {
  success: boolean;
  unconfigured?: boolean;
  officialAckNumber?: string;
  error?: string;
}

export interface SyncTransport {
  syncComplaint(
    complaint: ComplaintRecord,
    attachments: ComplaintAttachmentRecord[]
  ): Promise<SyncTransportResult>;
}

/**
 * Default Phase 3 transport: does not invent a backend endpoint or send requests
 * to nonexistent servers. Keeps queued items safely stored locally.
 */
export const UnconfiguredSyncTransport: SyncTransport = {
  async syncComplaint(): Promise<SyncTransportResult> {
    return {
      success: false,
      unconfigured: true,
      error: 'Pending server integration: No verified government backend endpoint is configured.',
    };
  },
};

export interface SyncBatchSummary {
  attempted: number;
  synced: number;
  failed: number;
  deferredUnconfigured: number;
  skippedDuplicate: number;
  results: Array<{
    queueId: string;
    entityId: string;
    status: 'synced' | 'failed' | 'deferred_unconfigured';
    error?: string;
  }>;
}

const DUPLICATE_WINDOW_MS = 30_000;

export const LOCAL_SAVE_CONFIRMATION_MESSAGE =
  'Complaint saved on this device. It has not yet been submitted to the government.';

/**
 * Maps a real SQLite ComplaintRecord to the UI CivicIssue shape without fabricating
 * government submission, officer assignment, or resolution status.
 */
export function mapComplaintRecordToCivicIssue(record: ComplaintRecord): CivicIssue {
  const isOfficial = record.server_status !== 'NOT_SUBMITTED' && Boolean(record.official_ack_number);
  const displayStatus: CivicIssue['status'] =
    record.server_status === 'RESOLVED_VERIFIED'
      ? 'Resolved'
      : record.server_status === 'ACKNOWLEDGED'
      ? 'Under Review'
      : record.server_status === 'SUBMITTED'
      ? 'Submitted'
      : 'Pending';

  return {
    id: record.id,
    ticketId: record.reference_id,
    title: record.title,
    category: record.category,
    description: record.description,
    status: displayStatus,
    priority: record.priority as PriorityLevel,
    priorityScore: 0,
    department: isOfficial ? 'Submitted to Backend' : 'Local Device Storage (Not Submitted)',
    date: new Date(record.created_at).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    timestamp: record.created_at,
    locationName: record.address || `${record.latitude.toFixed(5)}, ${record.longitude.toFixed(5)}`,
    lat: record.latitude,
    lng: record.longitude,
    reporter: record.citizen_id ? 'Local Citizen Profile' : 'Local Device Reporter',
    breakdown: {
      severity: 0,
      publicImpact: 0,
      safetyRisk: 0,
    },
    recommendation:
      record.server_status === 'NOT_SUBMITTED'
        ? LOCAL_SAVE_CONFIRMATION_MESSAGE
        : `Server status: ${record.server_status}`,
    aiConfidence: 0,
    slaDeadline: 0,
    slaBreached: false,
    escalationLevel: 0,
    assignedOfficer: isOfficial ? 'Pending Authority Assignment' : 'Not Submitted to Authority',
    localStatus: record.local_status,
    serverStatus: record.server_status,
    officialAckNumber: record.official_ack_number,
  } as CivicIssue & {
    localStatus: string;
    serverStatus: string;
    officialAckNumber: string | null;
  };
}

export class CivicOfflineService {
  private readonly dbManager: DatabaseManager;
  private readonly storage: AttachmentStorageService;
  private complaintRepo: ComplaintRepository | null = null;
  private attachmentRepo: AttachmentRepository | null = null;
  private syncQueueRepo: SyncQueueRepository | null = null;
  private initialized = false;

  // Duplicate submission & duplicate sync guards
  private readonly activeSubmissionFingerprints = new Map<string, number>();
  private syncInProgress = false;
  private readonly activeSyncEntityIds = new Set<string>();
  private readonly listeners = new Set<() => void>();

  constructor(
    dbMgr: DatabaseManager = databaseManager,
    attachmentStorage: AttachmentStorageService = new AttachmentStorageService()
  ) {
    this.dbManager = dbMgr;
    this.storage = attachmentStorage;
  }

  async initialize(customAdapter?: SQLiteAdapter): Promise<{
    adapterName: string;
    isNative: boolean;
    isPersistent: boolean;
  }> {
    const info = await this.dbManager.initialize(customAdapter);
    const adapter = this.dbManager.getAdapter();
    this.complaintRepo = new ComplaintRepository(adapter, this.storage);
    this.attachmentRepo = new AttachmentRepository(adapter, this.storage);
    this.syncQueueRepo = new SyncQueueRepository(adapter);
    this.initialized = true;

    return {
      adapterName: info.adapterName,
      isNative: info.isNative,
      isPersistent: info.isNative || info.adapterName === 'node:sqlite',
    };
  }

  private ensureReady(): {
    complaintRepo: ComplaintRepository;
    attachmentRepo: AttachmentRepository;
    syncQueueRepo: SyncQueueRepository;
  } {
    if (!this.initialized || !this.complaintRepo || !this.attachmentRepo || !this.syncQueueRepo) {
      throw new DatabaseError('DB_INIT_FAILED', 'CivicOfflineService is not initialized.');
    }
    return {
      complaintRepo: this.complaintRepo,
      attachmentRepo: this.attachmentRepo,
      syncQueueRepo: this.syncQueueRepo,
    };
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((cb) => cb());
  }

  private buildFingerprint(input: LocalComplaintSubmissionInput): string {
    return [
      input.title.trim().toLowerCase(),
      input.description.trim().toLowerCase(),
      input.category.trim().toLowerCase(),
      input.latitude.toFixed(4),
      input.longitude.toFixed(4),
    ].join('|');
  }

  /**
   * Saves a complaint locally in SQLite, stores any attachment on the filesystem,
   * records initial status history, and enqueues a pending sync entry.
   * Prevents duplicate submissions from rapid/repeated taps.
   */
  async submitComplaintLocally(
    input: LocalComplaintSubmissionInput
  ): Promise<LocalComplaintSubmissionResult> {
    const { complaintRepo, attachmentRepo } = this.ensureReady();
    const fingerprint = this.buildFingerprint(input);
    const now = Date.now();

    const lastSeen = this.activeSubmissionFingerprints.get(fingerprint);
    if (lastSeen && now - lastSeen < DUPLICATE_WINDOW_MS) {
      throw new DatabaseError(
        'DB_DUPLICATE_REFERENCE',
        'Duplicate submission prevented: this complaint was already saved just now.'
      );
    }

    this.activeSubmissionFingerprints.set(fingerprint, now);

    let createdComplaint: ComplaintRecord | null = null;
    try {
      createdComplaint = await complaintRepo.create({
        citizen_id: input.citizenId ?? null,
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        latitude: input.latitude,
        longitude: input.longitude,
        address: input.address,
        queueForSync: true,
        initialRemarks: LOCAL_SAVE_CONFIRMATION_MESSAGE,
      });

      const attachments: ComplaintAttachmentRecord[] = [];
      if (input.imageDataUrlOrBase64) {
        try {
          const att = await attachmentRepo.addImageAttachment(
            createdComplaint.id,
            input.imageDataUrlOrBase64,
            input.imageMimeType
          );
          attachments.push(att);
        } catch (attErr) {
          // Roll back complaint record if attachment validation/storage fails so no partial record remains
          await complaintRepo.delete(createdComplaint.id);
          throw attErr;
        }
      }

      const history = await complaintRepo.getStatusHistory(createdComplaint.id);
      this.notifyListeners();

      return {
        complaint: createdComplaint,
        attachments,
        history,
        confirmationMessage: LOCAL_SAVE_CONFIRMATION_MESSAGE,
      };
    } catch (err) {
      this.activeSubmissionFingerprints.delete(fingerprint);
      throw err;
    }
  }

  async listLocalComplaints(): Promise<ComplaintRecord[]> {
    const { complaintRepo } = this.ensureReady();
    return complaintRepo.listAll();
  }

  async searchByReferenceId(referenceId: string): Promise<ComplaintRecord | null> {
    const { complaintRepo } = this.ensureReady();
    const trimmed = referenceId.trim();
    if (!trimmed) return null;
    return complaintRepo.findByReferenceId(trimmed);
  }

  async getComplaintDetails(complaintId: string): Promise<LocalComplaintDetails | null> {
    const { complaintRepo, attachmentRepo, syncQueueRepo } = this.ensureReady();
    const complaint = await complaintRepo.findById(complaintId);
    if (!complaint) return null;

    const attachmentRecords = await attachmentRepo.listByComplaintId(complaint.id);
    const attachments = await Promise.all(
      attachmentRecords.map(async (record) => {
        const readResult = await attachmentRepo.readAttachmentFile(record.id);
        if (readResult.exists === true) {
          return {
            record,
            base64Data: readResult.base64Data,
            fileMissing: false,
          };
        }
        return {
          record,
          base64Data: null,
          fileMissing: true,
          error: readResult.error,
        };
      })
    );

    const history = await complaintRepo.getStatusHistory(complaint.id);
    const pendingItems = await syncQueueRepo.listPending(200);
    const pendingSync =
      pendingItems.find((item) => item.entity_type === 'complaint' && item.entity_id === complaint.id) ??
      null;

    return {
      complaint,
      attachments,
      history,
      pendingSync,
    };
  }

  async deleteLocalComplaint(complaintId: string): Promise<boolean> {
    const { complaintRepo } = this.ensureReady();
    const deleted = await complaintRepo.delete(complaintId);
    if (deleted) {
      this.notifyListeners();
    }
    return deleted;
  }

  async listSyncQueue(): Promise<SyncQueueRecord[]> {
    const { syncQueueRepo } = this.ensureReady();
    return syncQueueRepo.listPending(100);
  }

  async countPendingSync(): Promise<number> {
    const { syncQueueRepo } = this.ensureReady();
    return syncQueueRepo.countPending();
  }

  /**
   * Processes pending sync queue items using the supplied transport.
   * By default uses UnconfiguredSyncTransport so no fake/nonexistent server
   * requests are made before Phase 4.
   */
  async processSyncQueue(
    transport: SyncTransport = UnconfiguredSyncTransport
  ): Promise<SyncBatchSummary> {
    const { complaintRepo, attachmentRepo, syncQueueRepo } = this.ensureReady();

    if (this.syncInProgress) {
      return {
        attempted: 0,
        synced: 0,
        failed: 0,
        deferredUnconfigured: 0,
        skippedDuplicate: 1,
        results: [],
      };
    }

    this.syncInProgress = true;
    const summary: SyncBatchSummary = {
      attempted: 0,
      synced: 0,
      failed: 0,
      deferredUnconfigured: 0,
      skippedDuplicate: 0,
      results: [],
    };

    try {
      const pending = await syncQueueRepo.listPending(50);

      for (const item of pending) {
        if (item.entity_type !== 'complaint') continue;
        if (this.activeSyncEntityIds.has(item.entity_id)) {
          summary.skippedDuplicate++;
          continue;
        }

        const complaint = await complaintRepo.findById(item.entity_id);
        if (!complaint) {
          await syncQueueRepo.remove(item.id);
          continue;
        }

        // Duplicate sync guard: already synced to backend
        if (complaint.local_status === 'SYNCED_TO_BACKEND' && complaint.server_status !== 'NOT_SUBMITTED') {
          await syncQueueRepo.remove(item.id);
          summary.skippedDuplicate++;
          continue;
        }

        this.activeSyncEntityIds.add(item.entity_id);
        summary.attempted++;

        try {
          const attachments = await attachmentRepo.listByComplaintId(complaint.id);
          const result = await transport.syncComplaint(complaint, attachments);

          if (result.success) {
            await complaintRepo.updateStatus(complaint.id, {
              local_status: 'SYNCED_TO_BACKEND',
              server_status: 'SUBMITTED',
              official_ack_number: result.officialAckNumber ?? null,
              remarks: result.officialAckNumber
                ? `Submitted to backend. Acknowledgement: ${result.officialAckNumber}`
                : 'Submitted to backend server.',
            });
            await syncQueueRepo.remove(item.id);
            summary.synced++;
            summary.results.push({
              queueId: item.id,
              entityId: item.entity_id,
              status: 'synced',
            });
          } else if (result.unconfigured) {
            // Keep pending cleanly without incrementing failure retry storms
            summary.deferredUnconfigured++;
            summary.results.push({
              queueId: item.id,
              entityId: item.entity_id,
              status: 'deferred_unconfigured',
              error: result.error,
            });
          } else {
            const errMsg = result.error || 'Synchronization request failed.';
            await syncQueueRepo.markRetryFailed(item.id, errMsg);
            await complaintRepo.updateStatus(complaint.id, {
              local_status: 'SYNC_FAILED',
              remarks: `Sync failed: ${errMsg}`,
            });
            summary.failed++;
            summary.results.push({
              queueId: item.id,
              entityId: item.entity_id,
              status: 'failed',
              error: errMsg,
            });
          }
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : String(err);
          await syncQueueRepo.markRetryFailed(item.id, errMsg);
          await complaintRepo.updateStatus(complaint.id, {
            local_status: 'SYNC_FAILED',
            remarks: `Interrupted sync: ${errMsg}`,
          });
          summary.failed++;
          summary.results.push({
            queueId: item.id,
            entityId: item.entity_id,
            status: 'failed',
            error: errMsg,
          });
        } finally {
          this.activeSyncEntityIds.delete(item.entity_id);
        }
      }

      this.notifyListeners();
      return summary;
    } finally {
      this.syncInProgress = false;
    }
  }
}

export const civicOfflineService = new CivicOfflineService();
