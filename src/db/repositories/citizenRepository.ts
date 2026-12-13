import { DatabaseError } from '../errors';
import { CitizenRecord, SQLiteAdapter, generateUuid } from '../types';

export interface CreateCitizenInput {
  id?: string;
  name: string;
  email?: string | null;
  phone?: string | null;
}

export class CitizenRepository {
  constructor(private readonly adapter: SQLiteAdapter) {}

  async create(input: CreateCitizenInput): Promise<CitizenRecord> {
    const trimmedName = input.name?.trim();
    if (!trimmedName) {
      throw new DatabaseError('DB_INVALID_INPUT', 'Citizen name is required.');
    }

    const now = Date.now();
    const record: CitizenRecord = {
      id: input.id || generateUuid(),
      name: trimmedName,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      created_at: now,
      updated_at: now,
    };

    await this.adapter.run(
      `INSERT INTO citizens (id, name, email, phone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [record.id, record.name, record.email, record.phone, record.created_at, record.updated_at]
    );

    return record;
  }

  async findById(id: string): Promise<CitizenRecord | null> {
    const rows = await this.adapter.query<CitizenRecord>(
      `SELECT id, name, email, phone, created_at, updated_at FROM citizens WHERE id = ?`,
      [id]
    );
    return rows[0] ?? null;
  }

  async listAll(): Promise<CitizenRecord[]> {
    return this.adapter.query<CitizenRecord>(
      `SELECT id, name, email, phone, created_at, updated_at FROM citizens ORDER BY created_at DESC`
    );
  }

  async update(id: string, updates: Partial<Pick<CitizenRecord, 'name' | 'email' | 'phone'>>): Promise<CitizenRecord> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new DatabaseError('DB_NOT_FOUND', `Citizen "${id}" not found.`);
    }

    const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
    if (!nextName) {
      throw new DatabaseError('DB_INVALID_INPUT', 'Citizen name cannot be empty.');
    }

    const now = Date.now();
    const nextEmail = updates.email !== undefined ? updates.email?.trim() || null : existing.email;
    const nextPhone = updates.phone !== undefined ? updates.phone?.trim() || null : existing.phone;

    await this.adapter.run(
      `UPDATE citizens SET name = ?, email = ?, phone = ?, updated_at = ? WHERE id = ?`,
      [nextName, nextEmail, nextPhone, now, id]
    );

    return {
      ...existing,
      name: nextName,
      email: nextEmail,
      phone: nextPhone,
      updated_at: now,
    };
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.adapter.run(`DELETE FROM citizens WHERE id = ?`, [id]);
    return res.changes > 0;
  }
}
