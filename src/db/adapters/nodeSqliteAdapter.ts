import { DatabaseSync, backup as sqliteBackup } from 'node:sqlite';
import { DatabaseError, mapSqliteError } from '../errors';
import { SQLiteAdapter, SQLRunResult } from '../types';

/**
 * Real SQLite adapter using Node's built-in `node:sqlite` (DatabaseSync).
 * Used for automated schema, migration, constraint, transaction, and persistence tests.
 */
export class NodeSqliteAdapter implements SQLiteAdapter {
  public readonly adapterName = 'node:sqlite';
  public readonly isNative = false;
  private db: DatabaseSync | null = null;
  private inTransaction = false;

  constructor(private readonly dbPath: string) {}

  async open(): Promise<void> {
    if (this.db) return;
    try {
      this.db = new DatabaseSync(this.dbPath);
      this.db.exec('PRAGMA foreign_keys = ON;');
      this.db.exec('PRAGMA journal_mode = WAL;');
    } catch (err) {
      try {
        this.db?.close();
      } catch {
        // Ignore close error on corrupt handle
      }
      this.db = null;
      throw mapSqliteError(err, `Failed to open SQLite database at "${this.dbPath}"`);
    }
  }

  async close(): Promise<void> {
    if (!this.db) return;
    try {
      this.db.close();
      this.db = null;
    } catch (err) {
      throw mapSqliteError(err, 'Failed to close SQLite database');
    }
  }

  private requireDb(): DatabaseSync {
    if (!this.db) {
      throw new DatabaseError('DB_INIT_FAILED', 'SQLite database is not open.');
    }
    return this.db;
  }

  async execute(sql: string): Promise<void> {
    try {
      this.requireDb().exec(sql);
    } catch (err) {
      throw mapSqliteError(err, 'SQLite execute failed');
    }
  }

  async run(sql: string, params: unknown[] = []): Promise<SQLRunResult> {
    try {
      const stmt = this.requireDb().prepare(sql);
      const res = stmt.run(...(params as any[]));
      return {
        changes: Number(res.changes ?? 0),
        lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : undefined,
      };
    } catch (err) {
      throw mapSqliteError(err, 'SQLite run failed');
    }
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    try {
      const stmt = this.requireDb().prepare(sql);
      return stmt.all(...(params as any[])) as T[];
    } catch (err) {
      throw mapSqliteError(err, 'SQLite query failed');
    }
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    const db = this.requireDb();
    if (this.inTransaction) {
      return fn();
    }
    this.inTransaction = true;
    try {
      db.exec('BEGIN IMMEDIATE;');
      const result = await fn();
      db.exec('COMMIT;');
      return result;
    } catch (err) {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // Ignore if already rolled back
      }
      if (err instanceof DatabaseError) throw err;
      throw mapSqliteError(err, 'SQLite transaction rolled back');
    } finally {
      this.inTransaction = false;
    }
  }

  async getSchemaVersion(): Promise<number> {
    const rows = await this.query<{ user_version: number }>('PRAGMA user_version;');
    return Number(rows[0]?.user_version ?? 0);
  }

  async setSchemaVersion(version: number): Promise<void> {
    const safeVersion = Math.max(0, Math.floor(Number(version)));
    await this.execute(`PRAGMA user_version = ${safeVersion};`);
  }

  async checkIntegrity(): Promise<boolean> {
    try {
      const rows = await this.query<{ integrity_check: string }>('PRAGMA integrity_check;');
      return rows.length === 1 && rows[0]?.integrity_check === 'ok';
    } catch (err) {
      throw mapSqliteError(err, 'SQLite integrity_check failed');
    }
  }

  async backup(destinationPath: string): Promise<void> {
    const db = this.requireDb();
    await sqliteBackup(db, destinationPath);
  }
}
