import { Capacitor } from '@capacitor/core';
import { BrowserDevAdapter } from './adapters/browserDevAdapter';
import { CapacitorSqliteAdapter } from './adapters/capacitorSqliteAdapter';
import { DatabaseError } from './errors';
import { LATEST_SCHEMA_VERSION, MigrationManager } from './migrations';
import { SQLiteAdapter } from './types';

export interface DatabaseInitResult {
  adapterName: string;
  isNative: boolean;
  previousVersion: number;
  currentVersion: number;
  appliedVersions: number[];
}

export class DatabaseManager {
  private adapter: SQLiteAdapter | null = null;
  private initialized = false;

  async initialize(
    customAdapter?: SQLiteAdapter,
    targetVersion: number = LATEST_SCHEMA_VERSION
  ): Promise<DatabaseInitResult> {
    if (this.initialized && this.adapter) {
      const currentVersion = await this.adapter.getSchemaVersion();
      return {
        adapterName: this.adapter.adapterName,
        isNative: this.adapter.isNative,
        previousVersion: currentVersion,
        currentVersion,
        appliedVersions: [],
      };
    }

    let selectedAdapter = customAdapter;
    if (!selectedAdapter) {
      if (Capacitor.isNativePlatform()) {
        selectedAdapter = new CapacitorSqliteAdapter('civic_ai_tn');
      } else {
        selectedAdapter = new BrowserDevAdapter();
      }
    }

    try {
      await selectedAdapter.open();
      const migrationManager = new MigrationManager(selectedAdapter);
      const migrationResult = await migrationManager.migrate(targetVersion);
      this.adapter = selectedAdapter;
      this.initialized = true;

      return {
        adapterName: selectedAdapter.adapterName,
        isNative: selectedAdapter.isNative,
        ...migrationResult,
      };
    } catch (err) {
      try {
        await selectedAdapter.close();
      } catch {
        // Ignore cleanup failure
      }
      this.adapter = null;
      this.initialized = false;
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('DB_INIT_FAILED', `Failed to initialize database: ${String(err)}`, err);
    }
  }

  getAdapter(): SQLiteAdapter {
    if (!this.adapter || !this.initialized) {
      throw new DatabaseError('DB_INIT_FAILED', 'DatabaseManager has not been initialized.');
    }
    return this.adapter;
  }

  isNativeSQLite(): boolean {
    return Boolean(this.adapter?.isNative);
  }

  async backup(destinationPath: string): Promise<void> {
    const adapter = this.getAdapter();
    if (!adapter.backup) {
      throw new DatabaseError(
        'DB_INIT_FAILED',
        `Backup is not supported by adapter "${adapter.adapterName}".`
      );
    }
    await adapter.backup(destinationPath);
  }

  async close(): Promise<void> {
    if (this.adapter) {
      await this.adapter.close();
      this.adapter = null;
      this.initialized = false;
    }
  }
}

export const databaseManager = new DatabaseManager();
