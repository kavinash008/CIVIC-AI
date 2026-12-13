import { AttachmentStorageService } from '../../storage/attachmentStorage';
import { DatabaseError } from '../errors';
import { ComplaintAttachmentRecord, SQLiteAdapter, generateUuid } from '../types';

export class AttachmentRepository {
  constructor(
    private readonly adapter: SQLiteAdapter,
    private readonly storage: AttachmentStorageService
  ) {}

  /**
   * Saves the image file to application storage first, then inserts metadata in SQLite.
   * If the DB insert fails (e.g. missing complaint_id FK), the written file is cleaned up
   * so no orphaned attachment file remains on disk.
   */
  async addImageAttachment(
    complaintId: string,
    base64OrDataUrl: string,
    declaredMimeType?: string
  ): Promise<ComplaintAttachmentRecord> {
    const attachmentId = generateUuid();
    const stored = await this.storage.saveImageAttachment(
      complaintId,
      attachmentId,
      base64OrDataUrl,
      declaredMimeType
    );

    const now = Date.now();
    const record: ComplaintAttachmentRecord = {
      id: attachmentId,
      complaint_id: complaintId,
      file_path: stored.filePath,
      mime_type: stored.mimeType,
      file_size: stored.fileSize,
      checksum: stored.checksum,
      created_at: now,
    };

    try {
      await this.adapter.run(
        `INSERT INTO complaint_attachments (
          id, complaint_id, file_path, mime_type, file_size, checksum, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          record.complaint_id,
          record.file_path,
          record.mime_type,
          record.file_size,
          record.checksum,
          record.created_at,
        ]
      );
      return record;
    } catch (err) {
      await this.storage.deleteAttachment(stored.filePath);
      throw err;
    }
  }

  async listByComplaintId(complaintId: string): Promise<ComplaintAttachmentRecord[]> {
    return this.adapter.query<ComplaintAttachmentRecord>(
      `SELECT id, complaint_id, file_path, mime_type, file_size, checksum, created_at
       FROM complaint_attachments
       WHERE complaint_id = ?
       ORDER BY created_at ASC`,
      [complaintId]
    );
  }

  async deleteAttachment(id: string): Promise<boolean> {
    const rows = await this.adapter.query<{ file_path: string }>(
      `SELECT file_path FROM complaint_attachments WHERE id = ?`,
      [id]
    );
    if (rows.length === 0) return false;

    const filePath = rows[0].file_path;
    const res = await this.adapter.run(`DELETE FROM complaint_attachments WHERE id = ?`, [id]);
    if (res.changes > 0) {
      await this.storage.deleteAttachment(filePath);
      return true;
    }
    return false;
  }

  async readAttachmentFile(
    id: string
  ): Promise<{ exists: true; record: ComplaintAttachmentRecord; base64Data: string } | { exists: false; error: string }> {
    const rows = await this.adapter.query<ComplaintAttachmentRecord>(
      `SELECT id, complaint_id, file_path, mime_type, file_size, checksum, created_at
       FROM complaint_attachments
       WHERE id = ?`,
      [id]
    );
    const record = rows[0];
    if (!record) {
      throw new DatabaseError('DB_NOT_FOUND', `Attachment record "${id}" not found.`);
    }

    const fileResult = await this.storage.readAttachment(record.file_path);
    if (fileResult.exists === false) {
      return { exists: false, error: fileResult.error };
    }
    return { exists: true, record, base64Data: fileResult.base64Data };
  }
}
