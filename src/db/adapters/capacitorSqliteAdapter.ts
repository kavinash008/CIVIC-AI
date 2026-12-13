import { CapacitorSQLite } from '@capacitor-community/sqlite';
import { DatabaseError, mapSqliteError } from '../errors';
import { SQLiteAdapter, SQLRunResult } from '../types';

export class CapacitorSqliteAdapter implements SQLiteAdapter {
  public readonly adapterName = 'capacitor-community-sqlite';
  public readonly isNative = true;
  private opened = false;
  private inTransaction = false;

  constructor(private readonly databaseName: string = 'civic_ai_tn') {}

  async open(): Promise<void> {
    if (this.opened) return;
    try {
      const dbOpen = await CapacitorSQLite.isDBOpen({
        database: this.databaseName,
        readonly: false,
      }).catch(() => ({ result: false }));

      if (!dbOpen.result) {
        try {
          await CapacitorSQLite.createConnection({
            database: this.databaseName,
            encrypted: false,
            mode: 'no-encryption',
            version: 1,
            readonly: false,
          });
        } catch (connErr) {
          const msg = connErr instanceof Error ? connErr.message : String(connErr);
          if (!msg.toLowerCase().includes('already exists')) {
            throw connErr;
          }
        }

        await CapacitorSQLite.open({
          database: this.databaseName,
          readonly: false,
        });
      }

      await this.execute('PRAGMA foreign_keys = ON;');
      this.opened = true;
    } catch (err) {
      throw mapSqliteError(err, `Failed to open Capacitor SQLite database "${this.databaseName}"`);
    }
  }

  async close(): Promise<void> {
    if (!this.opened) return;
    try {
      await CapacitorSQLite.closeConnection({
        database: this.databaseName,
        readonly: false,
      });
      this.opened = false;
    } catch (err) {
      throw mapSqliteError(err, `Failed to close Capacitor SQLite database "${this.databaseName}"`);
    }
  }

  async execute(sql: string): Promise<void> {
    try {
      await CapacitorSQLite.execute({
        database: this.databaseName,
        statements: sql,
        transaction: false,
      });
    } catch (err) {
      throw mapSqliteError(err, 'SQLite execute failed');
    }
  }

  async run(sql: string, params: unknown[] = []): Promise<SQLRunResult> {
    try {
      const res = await CapacitorSQLite.run({
        database: this.databaseName,
        statement: sql,
        values: params,
        transaction: false,
      });
      return {
        changes: res.changes?.changes ?? 0,
        lastInsertRowid: res.changes?.lastId,
      };
    } catch (err) {
      throw mapSqliteError(err, 'SQLite run failed');
    }
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    try {
      const res = await CapacitorSQLite.query({
        database: this.databaseName,
        statement: sql,
        values: params,
      });
      return (res.values ?? []) as T[];
    } catch (err) {
      throw mapSqliteError(err, 'SQLite query failed');
    }
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    if (this.inTransaction) {
      return fn();
    }
    this.inTransaction = true;
    try {
      await CapacitorSQLite.beginTransaction({ database: this.databaseName, readonly: false });
      const result = await fn();
      await CapacitorSQLite.commitTransaction({ database: this.databaseName, readonly: false });
      return result;
    } catch (err) {
      try {
        await CapacitorSQLite.rollbackTransaction({ database: this.databaseName, readonly: false });
      } catch {
        // Ignore rollback failure if connection was already aborted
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
    const rows = await this.query<{ integrity_check: string }>('PRAGMA integrity_check;');
    return rows.length === 1 && rows[0]?.integrity_check === 'ok';
  }
}
