import { DatabaseError, mapSqliteError } from './errors';
import { SQLiteAdapter } from './types';

export interface MigrationStep {
  version: number;
  name: string;
  upSql: string[];
}

export const MIGRATIONS: MigrationStep[] = [
  {
    version: 1,
    name: 'initial_civic_schema',
    upSql: [
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS citizens (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL CHECK(length(trim(name)) > 0),
        email TEXT,
        phone TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS complaints (
        id TEXT PRIMARY KEY,
        reference_id TEXT NOT NULL UNIQUE,
        citizen_id TEXT REFERENCES citizens(id) ON DELETE SET NULL,
        title TEXT NOT NULL CHECK(length(trim(title)) > 0),
        description TEXT NOT NULL CHECK(length(trim(description)) > 0),
        category TEXT NOT NULL CHECK(length(trim(category)) > 0),
        priority TEXT NOT NULL CHECK(priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        address TEXT NOT NULL,
        local_status TEXT NOT NULL CHECK(local_status IN ('SAVED_LOCALLY', 'QUEUED_FOR_SYNC', 'SYNC_FAILED', 'SYNCED_TO_BACKEND')),
        server_status TEXT NOT NULL CHECK(server_status IN ('NOT_SUBMITTED', 'SUBMITTED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED_VERIFIED', 'REJECTED')),
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS complaint_attachments (
        id TEXT PRIMARY KEY,
        complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
        file_path TEXT NOT NULL CHECK(length(trim(file_path)) > 0),
        mime_type TEXT NOT NULL,
        file_size INTEGER NOT NULL CHECK(file_size > 0),
        created_at INTEGER NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS complaint_status_history (
        id TEXT PRIMARY KEY,
        complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
        previous_status TEXT,
        new_status TEXT NOT NULL,
        remarks TEXT,
        created_at INTEGER NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS user_preferences (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT PRIMARY KEY,
        entity_type TEXT NOT NULL CHECK(entity_type IN ('complaint', 'attachment', 'citizen')),
        entity_id TEXT NOT NULL,
        operation TEXT NOT NULL CHECK(operation IN ('CREATE', 'UPDATE', 'DELETE')),
        retry_count INTEGER NOT NULL DEFAULT 0 CHECK(retry_count >= 0),
        last_error TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );`,
      `CREATE INDEX IF NOT EXISTS idx_complaints_reference_id ON complaints(reference_id);`,
      `CREATE INDEX IF NOT EXISTS idx_complaints_citizen_id ON complaints(citizen_id);`,
      `CREATE INDEX IF NOT EXISTS idx_complaints_local_status ON complaints(local_status);`,
      `CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints(created_at DESC);`,
      `CREATE INDEX IF NOT EXISTS idx_attachments_complaint_id ON complaint_attachments(complaint_id);`,
      `CREATE INDEX IF NOT EXISTS idx_status_history_complaint_id ON complaint_status_history(complaint_id, created_at DESC);`,
      `CREATE INDEX IF NOT EXISTS idx_sync_queue_entity ON sync_queue(entity_type, entity_id);`,
      `CREATE INDEX IF NOT EXISTS idx_sync_queue_retry ON sync_queue(retry_count, created_at ASC);`,
    ],
  },
  {
    version: 2,
    name: 'add_official_ack_and_attachment_checksum',
    upSql: [
      `ALTER TABLE complaints ADD COLUMN official_ack_number TEXT;`,
      `ALTER TABLE complaint_attachments ADD COLUMN checksum TEXT;`,
      `CREATE INDEX IF NOT EXISTS idx_complaints_official_ack ON complaints(official_ack_number);`,
    ],
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

export class MigrationManager {
  constructor(private readonly adapter: SQLiteAdapter) {}

  async migrate(targetVersion: number = LATEST_SCHEMA_VERSION): Promise<{
    previousVersion: number;
    currentVersion: number;
    appliedVersions: number[];
  }> {
    try {
      await this.adapter.execute('PRAGMA foreign_keys = ON;');

      if (this.adapter.checkIntegrity) {
        const ok = await this.adapter.checkIntegrity();
        if (!ok) {
          throw new DatabaseError('DB_CORRUPT_OR_UNREADABLE', 'SQLite PRAGMA integrity_check failed.');
        }
      }

      const previousVersion = await this.adapter.getSchemaVersion();
      const pending = MIGRATIONS.filter(
        (m) => m.version > previousVersion && m.version <= targetVersion
      ).sort((a, b) => a.version - b.version);

      const appliedVersions: number[] = [];

      for (const migration of pending) {
        await this.adapter.transaction(async () => {
          for (const stmt of migration.upSql) {
            await this.adapter.execute(stmt);
          }
          await this.adapter.run(
            `INSERT OR REPLACE INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)`,
            [migration.version, migration.name, Date.now()]
          );
          await this.adapter.setSchemaVersion(migration.version);
        });
        appliedVersions.push(migration.version);
      }

      const currentVersion = await this.adapter.getSchemaVersion();
      return { previousVersion, currentVersion, appliedVersions };
    } catch (err) {
      if (err instanceof DatabaseError) {
        throw err;
      }
      const mapped = mapSqliteError(err, 'Schema migration failed');
      throw new DatabaseError(
        mapped.code === 'DB_CORRUPT_OR_UNREADABLE' ? 'DB_CORRUPT_OR_UNREADABLE' : 'DB_MIGRATION_FAILED',
        mapped.message,
        err
      );
    }
  }
}
