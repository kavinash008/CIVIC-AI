import { DatabaseError } from '../errors';
import { SQLiteAdapter, SyncEntityType, SyncOperation, SyncQueueRecord, generateUuid } from '../types';

export interface EnqueueSyncInput {
  entity_type: SyncEntityType;
  entity_id: string;
  operation: SyncOperation;
}

export class SyncQueueRepository {
  constructor(private readonly adapter: SQLiteAdapter) {}

  async enqueue(input: EnqueueSyncInput): Promise<SyncQueueRecord> {
    if (!input.entity_id?.trim()) {
      throw new DatabaseError('DB_INVALID_INPUT', 'entity_id is required for sync_queue.');
    }

    const now = Date.now();
    const record: SyncQueueRecord = {
      id: generateUuid(),
      entity_type: input.entity_type,
      entity_id: input.entity_id.trim(),
      operation: input.operation,
      retry_count: 0,
      last_error: null,
      created_at: now,
      updated_at: now,
    };

    await this.adapter.run(
      `INSERT INTO sync_queue (
        id, entity_type, entity_id, operation, retry_count, last_error, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.entity_type,
        record.entity_id,
        record.operation,
        record.retry_count,
        record.last_error,
        record.created_at,
        record.updated_at,
      ]
    );

    return record;
  }

  async listPending(limit = 50): Promise<SyncQueueRecord[]> {
    return this.adapter.query<SyncQueueRecord>(
      `SELECT id, entity_type, entity_id, operation, retry_count, last_error, created_at, updated_at
       FROM sync_queue
       ORDER BY created_at ASC
       LIMIT ?`,
      [limit]
    );
  }

  async markRetryFailed(id: string, errorMessage: string): Promise<void> {
    const now = Date.now();
    await this.adapter.run(
      `UPDATE sync_queue
       SET retry_count = retry_count + 1, last_error = ?, updated_at = ?
       WHERE id = ?`,
      [errorMessage, now, id]
    );
  }

  async remove(id: string): Promise<boolean> {
    const res = await this.adapter.run(`DELETE FROM sync_queue WHERE id = ?`, [id]);
    return res.changes > 0;
  }

  async countPending(): Promise<number> {
    const rows = await this.adapter.query<{ count: number }>(`SELECT COUNT(*) as count FROM sync_queue`);
    return Number(rows[0]?.count ?? 0);
  }
}
