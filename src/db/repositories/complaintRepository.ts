import { AttachmentStorageService } from '../../storage/attachmentStorage';
import { DatabaseError } from '../errors';
import {
  ComplaintPriority,
  ComplaintRecord,
  ComplaintStatusHistoryRecord,
  CreateComplaintInput,
  LocalComplaintStatus,
  SQLiteAdapter,
  ServerComplaintStatus,
  generateLocalReferenceId,
  generateUuid,
} from '../types';

const VALID_PRIORITIES = new Set<ComplaintPriority>(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);

export interface ComplaintWithHistory {
  complaint: ComplaintRecord;
  history: ComplaintStatusHistoryRecord[];
}

export class ComplaintRepository {
  constructor(
    private readonly adapter: SQLiteAdapter,
    private readonly attachmentStorage?: AttachmentStorageService
  ) {}

  private validateCreateInput(input: CreateComplaintInput): void {
    if (!input.title?.trim()) {
      throw new DatabaseError('DB_INVALID_INPUT', 'Complaint title is required.');
    }
    if (!input.description?.trim()) {
      throw new DatabaseError('DB_INVALID_INPUT', 'Complaint description is required.');
    }
    if (!input.category?.trim()) {
      throw new DatabaseError('DB_INVALID_INPUT', 'Complaint category is required.');
    }
    if (!VALID_PRIORITIES.has(input.priority)) {
      throw new DatabaseError('DB_INVALID_INPUT', `Invalid priority "${input.priority}".`);
    }
    if (!Number.isFinite(input.latitude) || input.latitude < -90 || input.latitude > 90) {
      throw new DatabaseError('DB_INVALID_INPUT', `Invalid latitude "${input.latitude}".`);
    }
    if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180) {
      throw new DatabaseError('DB_INVALID_INPUT', `Invalid longitude "${input.longitude}".`);
    }
  }

  /**
   * Atomically creates a complaint, its initial status history entry, and an optional sync_queue entry.
   * Rolls back all writes if any step fails.
   */
  async create(input: CreateComplaintInput): Promise<ComplaintRecord> {
    this.validateCreateInput(input);

    const now = Date.now();
    const id = input.id || generateUuid();
    const referenceId = input.reference_id || generateLocalReferenceId(now);
    const localStatus: LocalComplaintStatus = input.queueForSync ? 'QUEUED_FOR_SYNC' : 'SAVED_LOCALLY';
    const serverStatus: ServerComplaintStatus = 'NOT_SUBMITTED';

    const record: ComplaintRecord = {
      id,
      reference_id: referenceId,
      citizen_id: input.citizen_id ?? null,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category.trim(),
      priority: input.priority,
      latitude: input.latitude,
      longitude: input.longitude,
      address: (input.address || '').trim(),
      local_status: localStatus,
      server_status: serverStatus,
      official_ack_number: null,
      created_at: now,
      updated_at: now,
    };

    await this.adapter.transaction(async () => {
      await this.adapter.run(
        `INSERT INTO complaints (
          id, reference_id, citizen_id, title, description, category, priority,
          latitude, longitude, address, local_status, server_status, official_ack_number,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          record.reference_id,
          record.citizen_id,
          record.title,
          record.description,
          record.category,
          record.priority,
          record.latitude,
          record.longitude,
          record.address,
          record.local_status,
          record.server_status,
          record.official_ack_number,
          record.created_at,
          record.updated_at,
        ]
      );

      await this.adapter.run(
        `INSERT INTO complaint_status_history (
          id, complaint_id, previous_status, new_status, remarks, created_at
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateUuid(),
          record.id,
          null,
          record.local_status,
          input.initialRemarks || 'Complaint saved locally on device.',
          now,
        ]
      );

      if (input.queueForSync) {
        await this.adapter.run(
          `INSERT INTO sync_queue (
            id, entity_type, entity_id, operation, retry_count, last_error, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [generateUuid(), 'complaint', record.id, 'CREATE', 0, null, now, now]
        );
      }
    });

    return record;
  }

  async findById(id: string): Promise<ComplaintRecord | null> {
    const rows = await this.adapter.query<ComplaintRecord>(
      `SELECT id, reference_id, citizen_id, title, description, category, priority,
              latitude, longitude, address, local_status, server_status, official_ack_number,
              created_at, updated_at
       FROM complaints
       WHERE id = ?`,
      [id]
    );
    return rows[0] ?? null;
  }

  async findByReferenceId(referenceId: string): Promise<ComplaintRecord | null> {
    const rows = await this.adapter.query<ComplaintRecord>(
      `SELECT id, reference_id, citizen_id, title, description, category, priority,
              latitude, longitude, address, local_status, server_status, official_ack_number,
              created_at, updated_at
       FROM complaints
       WHERE reference_id = ?`,
      [referenceId]
    );
    return rows[0] ?? null;
  }

  async listAll(): Promise<ComplaintRecord[]> {
    return this.adapter.query<ComplaintRecord>(
      `SELECT id, reference_id, citizen_id, title, description, category, priority,
              latitude, longitude, address, local_status, server_status, official_ack_number,
              created_at, updated_at
       FROM complaints
       ORDER BY created_at DESC`
    );
  }

  async getStatusHistory(complaintId: string): Promise<ComplaintStatusHistoryRecord[]> {
    return this.adapter.query<ComplaintStatusHistoryRecord>(
      `SELECT id, complaint_id, previous_status, new_status, remarks, created_at
       FROM complaint_status_history
       WHERE complaint_id = ?
       ORDER BY created_at ASC`,
      [complaintId]
    );
  }

  async updateStatus(
    id: string,
    updates: {
      local_status?: LocalComplaintStatus;
      server_status?: ServerComplaintStatus;
      official_ack_number?: string | null;
      remarks?: string;
    }
  ): Promise<ComplaintRecord> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new DatabaseError('DB_NOT_FOUND', `Complaint "${id}" not found.`);
    }

    const nextLocal = updates.local_status ?? existing.local_status;
    const nextServer = updates.server_status ?? existing.server_status;
    const nextAck =
      updates.official_ack_number !== undefined
        ? updates.official_ack_number
        : existing.official_ack_number;
    const now = Date.now();

    await this.adapter.transaction(async () => {
      await this.adapter.run(
        `UPDATE complaints
         SET local_status = ?, server_status = ?, official_ack_number = ?, updated_at = ?
         WHERE id = ?`,
        [nextLocal, nextServer, nextAck, now, id]
      );

      await this.adapter.run(
        `INSERT INTO complaint_status_history (
          id, complaint_id, previous_status, new_status, remarks, created_at
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateUuid(),
          id,
          `${existing.local_status}/${existing.server_status}`,
          `${nextLocal}/${nextServer}`,
          updates.remarks || 'Status updated.',
          now,
        ]
      );
    });

    return {
      ...existing,
      local_status: nextLocal,
      server_status: nextServer,
      official_ack_number: nextAck,
      updated_at: now,
    };
  }

  async delete(id: string): Promise<boolean> {
    const attachments = await this.adapter.query<{ file_path: string }>(
      `SELECT file_path FROM complaint_attachments WHERE complaint_id = ?`,
      [id]
    );

    const deleted = await this.adapter.transaction(async () => {
      await this.adapter.run(
        `DELETE FROM sync_queue WHERE entity_type = 'complaint' AND entity_id = ?`,
        [id]
      );
      const res = await this.adapter.run(`DELETE FROM complaints WHERE id = ?`, [id]);
      return res.changes > 0;
    });

    if (deleted && this.attachmentStorage) {
      for (const att of attachments) {
        await this.attachmentStorage.deleteAttachment(att.file_path);
      }
    }

    return deleted;
  }
}
