import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseManager } from '../src/db/database';
import { NodeSqliteAdapter } from '../src/db/adapters/nodeSqliteAdapter';
import { DatabaseError } from '../src/db/errors';
import {
  CivicOfflineService,
  LOCAL_SAVE_CONFIRMATION_MESSAGE,
  SyncTransport,
  UnconfiguredSyncTransport,
} from '../src/services/civicOfflineService';
import { deriveConnectionUiState } from '../src/services/networkService';
import { AttachmentStorageService, FileBackend } from '../src/storage/attachmentStorage';

class NodeDiskFileBackend implements FileBackend {
  constructor(private readonly rootDir: string) {}

  private resolveSafe(relativePath: string): string {
    return path.join(this.rootDir, relativePath);
  }

  async writeBase64File(relativePath: string, base64Data: string): Promise<void> {
    const full = this.resolveSafe(relativePath);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, Buffer.from(base64Data, 'base64'));
  }

  async readBase64File(relativePath: string): Promise<string> {
    const buf = await fs.readFile(this.resolveSafe(relativePath));
    return buf.toString('base64');
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      await fs.access(this.resolveSafe(relativePath));
      return true;
    } catch {
      return false;
    }
  }

  async deleteFile(relativePath: string): Promise<void> {
    try {
      await fs.unlink(this.resolveSafe(relativePath));
    } catch (err: any) {
      if (err?.code !== 'ENOENT') throw err;
    }
  }

  async renameFile(fromPath: string, toPath: string): Promise<void> {
    const fromFull = this.resolveSafe(fromPath);
    const toFull = this.resolveSafe(toPath);
    await fs.mkdir(path.dirname(toFull), { recursive: true });
    await fs.rename(fromFull, toFull);
  }
}

async function createOfflineTestEnv() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'civic-ai-phase3-'));
  const dbPath = path.join(dir, 'civic_ai_p3.db');
  const filesDir = path.join(dir, 'files');
  await fs.mkdir(filesDir, { recursive: true });
  const backend = new NodeDiskFileBackend(filesDir);
  const storage = new AttachmentStorageService(backend);
  return { dir, dbPath, filesDir, backend, storage };
}

test('1-3 & 9. Offline complaint creation, attachment persistence, status history, and restart retrieval', async () => {
  const { dir, dbPath, storage } = await createOfflineTestEnv();
  try {
    const db1 = new DatabaseManager();
    const service1 = new CivicOfflineService(db1, storage);
    await service1.initialize(new NodeSqliteAdapter(dbPath));

    const sampleImg = Buffer.from('offline-road-pothole-photo').toString('base64');
    const result = await service1.submitComplaintLocally({
      title: 'Waterlogging near T. Nagar Bus Terminus',
      description: 'Blocked stormwater drain causing knee-deep water.',
      category: 'Drainage',
      priority: 'HIGH',
      latitude: 13.0418,
      longitude: 80.2341,
      address: 'T. Nagar, Chennai',
      imageDataUrlOrBase64: `data:image/jpeg;base64,${sampleImg}`,
    });

    assert.equal(result.confirmationMessage, LOCAL_SAVE_CONFIRMATION_MESSAGE);
    assert.match(result.complaint.reference_id, /^LOC-TN-\d{8}-[A-F0-9]{8}$/);
    assert.equal(result.complaint.local_status, 'QUEUED_FOR_SYNC');
    assert.equal(result.complaint.server_status, 'NOT_SUBMITTED');
    assert.equal(result.complaint.official_ack_number, null);
    assert.equal(result.attachments.length, 1);
    assert.equal(result.history.length, 1);

    // Close DB and simulate app restart
    await db1.close();

    const db2 = new DatabaseManager();
    const service2 = new CivicOfflineService(db2, storage);
    await service2.initialize(new NodeSqliteAdapter(dbPath));

    const foundByRef = await service2.searchByReferenceId(result.complaint.reference_id);
    assert.ok(foundByRef);
    assert.equal(foundByRef.id, result.complaint.id);

    const details = await service2.getComplaintDetails(result.complaint.id);
    assert.ok(details);
    assert.equal(details.attachments.length, 1);
    assert.equal(details.attachments[0].fileMissing, false);
    assert.equal(details.attachments[0].base64Data, sampleImg);
    assert.equal(details.history.length, 1);
    assert.ok(details.pendingSync);

    await db2.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('4 & 10. Duplicate submission prevention and invalid input rejection', async () => {
  const { dir, dbPath, storage } = await createOfflineTestEnv();
  try {
    const db = new DatabaseManager();
    const service = new CivicOfflineService(db, storage);
    await service.initialize(new NodeSqliteAdapter(dbPath));

    // Invalid input
    await assert.rejects(
      () =>
        service.submitComplaintLocally({
          title: '',
          description: 'Missing title',
          category: 'Road',
          priority: 'LOW',
          latitude: 13.0,
          longitude: 80.2,
          address: 'Chennai',
        }),
      (err: unknown) => err instanceof DatabaseError && err.code === 'DB_INVALID_INPUT'
    );

    const validInput = {
      title: 'Streetlight pole damaged',
      description: 'Leaning pole near school gate',
      category: 'Electrical',
      priority: 'CRITICAL' as const,
      latitude: 13.0827,
      longitude: 80.2707,
      address: 'Anna Nagar',
    };

    await service.submitComplaintLocally(validInput);

    // Rapid duplicate submit
    await assert.rejects(
      () => service.submitComplaintLocally(validInput),
      (err: unknown) => err instanceof DatabaseError && err.code === 'DB_DUPLICATE_REFERENCE'
    );

    const all = await service.listLocalComplaints();
    assert.equal(all.length, 1);

    await db.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('5 & 7. Sync queue persistence, unconfigured deferral, interrupted sync, and retry recovery', async () => {
  const { dir, dbPath, storage } = await createOfflineTestEnv();
  try {
    const db = new DatabaseManager();
    const service = new CivicOfflineService(db, storage);
    await service.initialize(new NodeSqliteAdapter(dbPath));

    const saved = await service.submitComplaintLocally({
      title: 'Broken manhole cover',
      description: 'Open manhole on main road',
      category: 'Drainage',
      priority: 'CRITICAL',
      latitude: 13.05,
      longitude: 80.25,
      address: 'Kodambakkam, Chennai',
    });

    // Unconfigured transport defers cleanly without discarding or incrementing failures
    const deferred = await service.processSyncQueue(UnconfiguredSyncTransport);
    assert.equal(deferred.deferredUnconfigured, 1);
    assert.equal(await service.countPendingSync(), 1);

    // Interrupted sync / network drop
    const failingTransport: SyncTransport = {
      async syncComplaint() {
        throw new Error('ECONNRESET: Network interrupted mid-request');
      },
    };
    const failedRun = await service.processSyncQueue(failingTransport);
    assert.equal(failedRun.failed, 1);

    const afterFail = await service.getComplaintDetails(saved.complaint.id);
    assert.ok(afterFail);
    assert.equal(afterFail.complaint.local_status, 'SYNC_FAILED');
    assert.equal(afterFail.complaint.server_status, 'NOT_SUBMITTED');
    assert.equal(afterFail.pendingSync?.retry_count, 1);
    assert.match(afterFail.pendingSync?.last_error || '', /ECONNRESET/);

    // Subsequent retry succeeds with official acknowledgement
    const succeedingTransport: SyncTransport = {
      async syncComplaint() {
        return { success: true, officialAckNumber: 'TN-GOV-ACK-9001' };
      },
    };
    const okRun = await service.processSyncQueue(succeedingTransport);
    assert.equal(okRun.synced, 1);
    assert.equal(await service.countPendingSync(), 0);

    const afterSync = await service.getComplaintDetails(saved.complaint.id);
    assert.ok(afterSync);
    assert.equal(afterSync.complaint.local_status, 'SYNCED_TO_BACKEND');
    assert.equal(afterSync.complaint.server_status, 'SUBMITTED');
    assert.equal(afterSync.complaint.official_ack_number, 'TN-GOV-ACK-9001');
    assert.equal(afterSync.history.length, 3);

    await db.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('6 & 8. Network UI state derivation and missing attachment safe handling', async () => {
  assert.equal(deriveConnectionUiState(false, false), 'OFFLINE_SAVED_LOCALLY');
  assert.equal(deriveConnectionUiState(true, false), 'ONLINE_PENDING_INTEGRATION');
  assert.equal(deriveConnectionUiState(true, true), 'ONLINE_SERVER_AVAILABLE');
  assert.equal(deriveConnectionUiState(true, true, true), 'LOCAL_SAVE_ERROR');

  const { dir, dbPath, backend, storage } = await createOfflineTestEnv();
  try {
    const db = new DatabaseManager();
    const service = new CivicOfflineService(db, storage);
    await service.initialize(new NodeSqliteAdapter(dbPath));

    const sampleImg = Buffer.from('test-image-bytes').toString('base64');
    const saved = await service.submitComplaintLocally({
      title: 'Garbage overflow',
      description: 'Uncollected waste bin',
      category: 'Sanitation',
      priority: 'MEDIUM',
      latitude: 13.06,
      longitude: 80.22,
      address: 'Vadapalani',
      imageDataUrlOrBase64: `data:image/png;base64,${sampleImg}`,
    });

    // Delete file behind SQLite's back to simulate missing attachment on disk
    await backend.deleteFile(saved.attachments[0].file_path);

    const details = await service.getComplaintDetails(saved.complaint.id);
    assert.ok(details);
    assert.equal(details.attachments.length, 1);
    assert.equal(details.attachments[0].fileMissing, true);
    assert.equal(details.attachments[0].base64Data, null);
    assert.ok(details.attachments[0].error);

    await db.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
