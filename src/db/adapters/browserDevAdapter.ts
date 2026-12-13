import { DatabaseError } from '../errors';
import { SQLiteAdapter, SQLRunResult } from '../types';

/**
 * Explicitly separated Browser Development Adapter.
 * NOTE: This is NOT native SQLite and does NOT pretend localStorage is equivalent to SQLite.
 * It provides an in-memory development fallback solely so Vite browser previews do not crash
 * when running outside Capacitor Android.
 */
export class BrowserDevAdapter implements SQLiteAdapter {
  public readonly adapterName = 'browser-dev-memory-adapter';
  public readonly isNative = false;
  private schemaVersion = 0;
  private opened = false;

  async open(): Promise<void> {
    this.opened = true;
  }

  async close(): Promise<void> {
    this.opened = false;
  }

  async execute(_sql: string): Promise<void> {
    if (!this.opened) {
      throw new DatabaseError('DB_INIT_FAILED', 'BrowserDevAdapter is not open.');
    }
  }

  async run(_sql: string, _params: unknown[] = []): Promise<SQLRunResult> {
    if (!this.opened) {
      throw new DatabaseError('DB_INIT_FAILED', 'BrowserDevAdapter is not open.');
    }
    return { changes: 0 };
  }

  async query<T = Record<string, unknown>>(_sql: string, _params: unknown[] = []): Promise<T[]> {
    if (!this.opened) {
      throw new DatabaseError('DB_INIT_FAILED', 'BrowserDevAdapter is not open.');
    }
    return [];
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    return fn();
  }

  async getSchemaVersion(): Promise<number> {
    return this.schemaVersion;
  }

  async setSchemaVersion(version: number): Promise<void> {
    this.schemaVersion = version;
  }
}
