import { DatabaseError } from '../errors';
import { SQLiteAdapter, UserPreferenceRecord } from '../types';

export class PreferencesRepository {
  constructor(private readonly adapter: SQLiteAdapter) {}

  async get(key: string): Promise<string | null> {
    const rows = await this.adapter.query<UserPreferenceRecord>(
      `SELECT key, value, updated_at FROM user_preferences WHERE key = ?`,
      [key]
    );
    return rows[0]?.value ?? null;
  }

  async set(key: string, value: string): Promise<UserPreferenceRecord> {
    const trimmedKey = key?.trim();
    if (!trimmedKey) {
      throw new DatabaseError('DB_INVALID_INPUT', 'Preference key cannot be empty.');
    }

    const now = Date.now();
    await this.adapter.run(
      `INSERT INTO user_preferences (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [trimmedKey, value, now]
    );

    return { key: trimmedKey, value, updated_at: now };
  }

  async delete(key: string): Promise<boolean> {
    const res = await this.adapter.run(`DELETE FROM user_preferences WHERE key = ?`, [key]);
    return res.changes > 0;
  }

  async getAll(): Promise<UserPreferenceRecord[]> {
    return this.adapter.query<UserPreferenceRecord>(
      `SELECT key, value, updated_at FROM user_preferences ORDER BY key ASC`
    );
  }
}
