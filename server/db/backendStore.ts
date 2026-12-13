import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type ServerUserRole = 'citizen' | 'official' | 'admin';
export type ServerComplaintStatus =
  | 'SUBMITTED'
  | 'ACKNOWLEDGED'
  | 'IN_PROGRESS'
  | 'RESOLVED_VERIFIED'
  | 'REJECTED';

export interface ServerUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  password_hash: string;
  role: ServerUserRole;
  department_id: string | null;
  is_active: number;
  created_at: number;
  updated_at: number;
}

export interface ServerComplaint {
  id: string;
  client_id: string;
  client_reference_id: string;
  official_ack_number: string;
  idempotency_key: string;
  citizen_id: string | null;
  department_id: string | null;
  title: string;
  description: string;
  category: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  latitude: number;
  longitude: number;
  address: string;
  server_status: ServerComplaintStatus;
  version: number;
  created_at: number;
  updated_at: number;
}

export interface ServerAttachment {
  id: string;
  complaint_id: string;
  storage_key: string;
  mime_type: string;
  file_size: number;
  sha256_checksum: string;
  created_at: number;
}

export interface ServerAuditLog {
  id: string;
  actor_user_id: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  ip_address: string | null;
  metadata_json: string | null;
  created_at: number;
}

export class BackendPersistenceError extends Error {
  constructor(
    public readonly code:
      | 'CONFLICT'
      | 'NOT_FOUND'
      | 'DUPLICATE'
      | 'VALIDATION'
      | 'CONFIG_ERROR'
      | 'FORBIDDEN',
    message: string
  ) {
    super(message);
    this.name = 'BackendPersistenceError';
  }
}

export interface CreateServerComplaintInput {
  client_id: string;
  client_reference_id: string;
  idempotency_key: string;
  citizen_id: string | null;
  department_id: string | null;
  title: string;
  description: string;
  category: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  latitude: number;
  longitude: number;
  address: string;
}

export class BackendStore {
  private db: DatabaseSync;
  public readonly provider: 'sqlite' | 'postgres';
  public readonly dbPath: string;

  constructor(options?: { provider?: string; databaseUrl?: string; sqlitePath?: string }) {
    const provider = (options?.provider || process.env.DB_PROVIDER || 'sqlite').toLowerCase();

    if (provider === 'postgres') {
      if (!options?.databaseUrl && !process.env.DATABASE_URL) {
        throw new BackendPersistenceError(
          'CONFIG_ERROR',
          'DB_PROVIDER=postgres requires DATABASE_URL. Refusing to fall back to in-memory storage.'
        );
      }
      throw new BackendPersistenceError(
        'CONFIG_ERROR',
        'PostgreSQL driver (pg) is not provisioned in this ₹0 offline workspace. Use server/db/migrations/001_initial_postgres.sql with PostgreSQL or set DB_PROVIDER=sqlite.'
      );
    }

    this.provider = 'sqlite';
    this.dbPath =
      options?.sqlitePath ||
      process.env.SQLITE_DB_PATH ||
      path.join(process.cwd(), 'data', 'civic_server.db');

    if (this.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }

    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.runMigrations();
  }

  private runMigrations(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS departments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        name_tamil TEXT,
        short_code TEXT NOT NULL UNIQUE,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE,
        phone TEXT UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('citizen', 'official', 'admin')),
        department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS complaints (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        client_reference_id TEXT NOT NULL,
        official_ack_number TEXT NOT NULL UNIQUE,
        idempotency_key TEXT NOT NULL UNIQUE,
        citizen_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        priority TEXT NOT NULL CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
        latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
        longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
        address TEXT NOT NULL,
        server_status TEXT NOT NULL CHECK (
          server_status IN ('SUBMITTED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED_VERIFIED', 'REJECTED')
        ),
        version INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        UNIQUE (client_id, client_reference_id)
      );

      CREATE TABLE IF NOT EXISTS complaint_attachments (
        id TEXT PRIMARY KEY,
        complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
        storage_key TEXT NOT NULL,
        mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
        file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 10485760),
        sha256_checksum TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS complaint_status_history (
        id TEXT PRIMARY KEY,
        complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
        previous_status TEXT,
        new_status TEXT NOT NULL,
        changed_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        remarks TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sync_idempotency_records (
        idempotency_key TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
        request_hash TEXT NOT NULL,
        response_json TEXT NOT NULL,
        status_code INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sla_configs (
        category_id TEXT PRIMARY KEY,
        config_json TEXT NOT NULL,
        updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        ip_address TEXT,
        metadata_json TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_srv_complaints_citizen ON complaints(citizen_id);
      CREATE INDEX IF NOT EXISTS idx_srv_complaints_dept ON complaints(department_id, server_status);
      CREATE INDEX IF NOT EXISTS idx_srv_complaints_created ON complaints(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_srv_audit_created ON audit_logs(created_at DESC);
    `);

    const row = this.db
      .prepare(`SELECT version FROM schema_migrations WHERE version = 1`)
      .get() as { version: number } | undefined;
    if (!row) {
      this.db
        .prepare(`INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)`)
        .run(1, '001_initial_server_schema', Date.now());
    }
  }

  private transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      this.db.exec('COMMIT;');
      return result;
    } catch (err) {
      try {
        this.db.exec('ROLLBACK;');
      } catch {
        // Ignore rollback errors
      }
      throw err;
    }
  }

  private generateAckNumber(now: number): string {
    const year = new Date(now).getUTCFullYear();
    const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `TN-CIV-${year}-${rand}`;
  }

  createUser(input: {
    id?: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    password_hash: string;
    role: ServerUserRole;
    department_id?: string | null;
  }): ServerUser {
    const now = Date.now();
    const user: ServerUser = {
      id: input.id || crypto.randomUUID(),
      name: input.name.trim(),
      email: input.email ? input.email.trim().toLowerCase() : null,
      phone: input.phone ? input.phone.trim() : null,
      password_hash: input.password_hash,
      role: input.role,
      department_id: input.department_id ?? null,
      is_active: 1,
      created_at: now,
      updated_at: now,
    };

    try {
      this.db
        .prepare(
          `INSERT INTO users (id, name, email, phone, password_hash, role, department_id, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          user.id,
          user.name,
          user.email,
          user.phone,
          user.password_hash,
          user.role,
          user.department_id,
          user.is_active,
          user.created_at,
          user.updated_at
        );
      return user;
    } catch (err: any) {
      if (String(err?.message || '').toLowerCase().includes('unique')) {
        throw new BackendPersistenceError('DUPLICATE', 'User with this email or phone already exists.');
      }
      throw err;
    }
  }

  findUserByEmailOrPhone(identifier: string): ServerUser | null {
    const clean = identifier.trim().toLowerCase();
    const row = this.db
      .prepare(`SELECT * FROM users WHERE lower(email) = ? OR phone = ?`)
      .get(clean, identifier.trim()) as unknown as ServerUser | undefined;
    return row ?? null;
  }

  createDepartment(input: { id: string; name: string; name_tamil?: string; short_code: string }): void {
    this.db
      .prepare(
        `INSERT OR IGNORE INTO departments (id, name, name_tamil, short_code, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(input.id, input.name, input.name_tamil ?? null, input.short_code, Date.now());
  }

  /**
   * Idempotent complaint creation with durable DB commit before returning acknowledgement.
   */
  createComplaintIdempotent(
    input: CreateServerComplaintInput,
    actor: { userId: string | null; role: string; ipAddress: string | null }
  ): { created: boolean; complaint: ServerComplaint; statusCode: number } {
    const requestHash = crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          client_id: input.client_id,
          client_reference_id: input.client_reference_id,
          title: input.title,
          description: input.description,
          category: input.category,
          priority: input.priority,
          latitude: input.latitude,
          longitude: input.longitude,
          address: input.address,
        })
      )
      .digest('hex');

    const existingIdem = this.db
      .prepare(`SELECT * FROM sync_idempotency_records WHERE idempotency_key = ?`)
      .get(input.idempotency_key) as
      | { request_hash: string; complaint_id: string; status_code: number }
      | undefined;

    if (existingIdem) {
      if (existingIdem.request_hash !== requestHash) {
        throw new BackendPersistenceError(
          'CONFLICT',
          'Idempotency-Key already used with a different complaint payload.'
        );
      }
      const existingComplaint = this.getComplaintById(existingIdem.complaint_id);
      if (!existingComplaint) {
        throw new BackendPersistenceError('NOT_FOUND', 'Referenced complaint no longer exists.');
      }
      return { created: false, complaint: existingComplaint, statusCode: 200 };
    }

    const existingByClientRef = this.db
      .prepare(`SELECT * FROM complaints WHERE client_id = ? AND client_reference_id = ?`)
      .get(input.client_id, input.client_reference_id) as unknown as ServerComplaint | undefined;

    if (existingByClientRef) {
      throw new BackendPersistenceError(
        'DUPLICATE',
        `Complaint with client_reference_id "${input.client_reference_id}" already exists for this client.`
      );
    }

    const now = Date.now();
    const complaint: ServerComplaint = {
      id: crypto.randomUUID(),
      client_id: input.client_id,
      client_reference_id: input.client_reference_id,
      official_ack_number: this.generateAckNumber(now),
      idempotency_key: input.idempotency_key,
      citizen_id: input.citizen_id,
      department_id: input.department_id,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category.trim(),
      priority: input.priority,
      latitude: input.latitude,
      longitude: input.longitude,
      address: input.address.trim(),
      server_status: 'SUBMITTED',
      version: 1,
      created_at: now,
      updated_at: now,
    };

    this.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO complaints (
            id, client_id, client_reference_id, official_ack_number, idempotency_key,
            citizen_id, department_id, title, description, category, priority,
            latitude, longitude, address, server_status, version, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          complaint.id,
          complaint.client_id,
          complaint.client_reference_id,
          complaint.official_ack_number,
          complaint.idempotency_key,
          complaint.citizen_id,
          complaint.department_id,
          complaint.title,
          complaint.description,
          complaint.category,
          complaint.priority,
          complaint.latitude,
          complaint.longitude,
          complaint.address,
          complaint.server_status,
          complaint.version,
          complaint.created_at,
          complaint.updated_at
        );

      this.db
        .prepare(
          `INSERT INTO complaint_status_history (
            id, complaint_id, previous_status, new_status, changed_by_user_id, remarks, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          complaint.id,
          null,
          'SUBMITTED',
          actor.userId,
          `Persisted by backend. Acknowledgement: ${complaint.official_ack_number}`,
          now
        );

      this.db
        .prepare(
          `INSERT INTO sync_idempotency_records (
            idempotency_key, client_id, complaint_id, request_hash, response_json, status_code, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          input.idempotency_key,
          input.client_id,
          complaint.id,
          requestHash,
          JSON.stringify({ success: true, complaint }),
          201,
          now
        );

      this.writeAuditLogUnsafe({
        actor_user_id: actor.userId,
        actor_role: actor.role,
        action: 'COMPLAINT_CREATED',
        entity_type: 'complaint',
        entity_id: complaint.id,
        ip_address: actor.ipAddress,
        metadata: { official_ack_number: complaint.official_ack_number },
      });
    });

    return { created: true, complaint, statusCode: 201 };
  }

  getComplaintById(id: string): ServerComplaint | null {
    const row = this.db
      .prepare(`SELECT * FROM complaints WHERE id = ?`)
      .get(id) as unknown as ServerComplaint | undefined;
    return row ?? null;
  }

  getComplaintByClientReference(clientReferenceId: string): ServerComplaint | null {
    const row = this.db
      .prepare(`SELECT * FROM complaints WHERE client_reference_id = ?`)
      .get(clientReferenceId) as unknown as ServerComplaint | undefined;
    return row ?? null;
  }

  listComplaints(filter?: { citizenId?: string; departmentId?: string }): ServerComplaint[] {
    if (filter?.citizenId) {
      return this.db
        .prepare(`SELECT * FROM complaints WHERE citizen_id = ? ORDER BY created_at DESC`)
        .all(filter.citizenId) as unknown as ServerComplaint[];
    }
    if (filter?.departmentId) {
      return this.db
        .prepare(`SELECT * FROM complaints WHERE department_id = ? ORDER BY created_at DESC`)
        .all(filter.departmentId) as unknown as ServerComplaint[];
    }
    return this.db
      .prepare(`SELECT * FROM complaints ORDER BY created_at DESC`)
      .all() as unknown as ServerComplaint[];
  }

  updateComplaintStatus(
    complaintId: string,
    input: {
      new_status: ServerComplaintStatus;
      expected_version: number;
      remarks?: string;
    },
    actor: { userId: string; role: ServerUserRole; departmentId: string | null; ipAddress: string | null }
  ): ServerComplaint {
    return this.transaction(() => {
      const existing = this.getComplaintById(complaintId);
      if (!existing) {
        throw new BackendPersistenceError('NOT_FOUND', `Complaint "${complaintId}" not found.`);
      }

      if (
        actor.role === 'official' &&
        existing.department_id &&
        actor.departmentId !== existing.department_id
      ) {
        throw new BackendPersistenceError(
          'FORBIDDEN',
          'Officer department jurisdiction does not match this complaint.'
        );
      }

      if (existing.version !== input.expected_version) {
        throw new BackendPersistenceError(
          'CONFLICT',
          `Version conflict: expected ${input.expected_version}, current server version is ${existing.version}.`
        );
      }

      const now = Date.now();
      const nextVersion = existing.version + 1;

      const updateRes = this.db
        .prepare(
          `UPDATE complaints
           SET server_status = ?, version = ?, updated_at = ?
           WHERE id = ? AND version = ?`
        )
        .run(input.new_status, nextVersion, now, complaintId, input.expected_version);

      if (Number(updateRes.changes) === 0) {
        throw new BackendPersistenceError('CONFLICT', 'Concurrent update conflict detected.');
      }

      this.db
        .prepare(
          `INSERT INTO complaint_status_history (
            id, complaint_id, previous_status, new_status, changed_by_user_id, remarks, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          complaintId,
          existing.server_status,
          input.new_status,
          actor.userId,
          input.remarks || `Status updated to ${input.new_status}`,
          now
        );

      this.writeAuditLogUnsafe({
        actor_user_id: actor.userId,
        actor_role: actor.role,
        action: 'COMPLAINT_STATUS_UPDATED',
        entity_type: 'complaint',
        entity_id: complaintId,
        ip_address: actor.ipAddress,
        metadata: {
          previous_status: existing.server_status,
          new_status: input.new_status,
          version: nextVersion,
        },
      });

      return {
        ...existing,
        server_status: input.new_status,
        version: nextVersion,
        updated_at: now,
      };
    });
  }

  addAttachment(
    complaintId: string,
    input: {
      storage_key: string;
      mime_type: string;
      file_size: number;
      sha256_checksum: string;
    },
    actor: { userId: string | null; role: string; ipAddress: string | null }
  ): ServerAttachment {
    const existing = this.getComplaintById(complaintId);
    if (!existing) {
      throw new BackendPersistenceError('NOT_FOUND', `Complaint "${complaintId}" not found.`);
    }

    const attachment: ServerAttachment = {
      id: crypto.randomUUID(),
      complaint_id: complaintId,
      storage_key: input.storage_key.trim(),
      mime_type: input.mime_type,
      file_size: input.file_size,
      sha256_checksum: input.sha256_checksum.toLowerCase(),
      created_at: Date.now(),
    };

    this.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO complaint_attachments (
            id, complaint_id, storage_key, mime_type, file_size, sha256_checksum, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          attachment.id,
          attachment.complaint_id,
          attachment.storage_key,
          attachment.mime_type,
          attachment.file_size,
          attachment.sha256_checksum,
          attachment.created_at
        );

      this.writeAuditLogUnsafe({
        actor_user_id: actor.userId,
        actor_role: actor.role,
        action: 'ATTACHMENT_ADDED',
        entity_type: 'complaint_attachment',
        entity_id: attachment.id,
        ip_address: actor.ipAddress,
        metadata: { complaint_id: complaintId, mime_type: attachment.mime_type },
      });
    });

    return attachment;
  }

  listAttachments(complaintId: string): ServerAttachment[] {
    return this.db
      .prepare(`SELECT * FROM complaint_attachments WHERE complaint_id = ? ORDER BY created_at ASC`)
      .all(complaintId) as unknown as ServerAttachment[];
  }

  getDepartmentAnalytics(): Array<{
    department_id: string | null;
    total_complaints: number;
    resolved_count: number;
    in_progress_count: number;
  }> {
    return this.db
      .prepare(
        `SELECT
           COALESCE(department_id, 'unassigned') as department_id,
           COUNT(*) as total_complaints,
           SUM(CASE WHEN server_status = 'RESOLVED_VERIFIED' THEN 1 ELSE 0 END) as resolved_count,
           SUM(CASE WHEN server_status IN ('ACKNOWLEDGED', 'IN_PROGRESS') THEN 1 ELSE 0 END) as in_progress_count
         FROM complaints
         GROUP BY COALESCE(department_id, 'unassigned')`
      )
      .all() as unknown as Array<{
      department_id: string | null;
      total_complaints: number;
      resolved_count: number;
      in_progress_count: number;
    }>;
  }

  listAuditLogs(limit = 100): ServerAuditLog[] {
    return this.db
      .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?`)
      .all(limit) as unknown as ServerAuditLog[];
  }

  private writeAuditLogUnsafe(entry: {
    actor_user_id: string | null;
    actor_role: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    ip_address: string | null;
    metadata?: Record<string, unknown>;
  }): void {
    this.db
      .prepare(
        `INSERT INTO audit_logs (
          id, actor_user_id, actor_role, action, entity_type, entity_id, ip_address, metadata_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        entry.actor_user_id,
        entry.actor_role,
        entry.action,
        entry.entity_type,
        entry.entity_id,
        entry.ip_address,
        entry.metadata ? JSON.stringify(entry.metadata) : null,
        Date.now()
      );
  }

  close(): void {
    this.db.close();
  }
}
