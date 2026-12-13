import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseManager } from '../src/db/database';
import { NodeSqliteAdapter } from '../src/db/adapters/nodeSqliteAdapter';
import { DatabaseError, StorageError } from '../src/db/errors';
import { LATEST_SCHEMA_VERSION } from '../src/db/migrations';
import { CitizenRepository } from '../src/db/repositories/citizenRepository';
import { ComplaintRepository } from '../src/db/repositories/complaintRepository';
import { AttachmentRepository } from '../src/db/repositories/attachmentRepository';
import { SyncQueueRepository } from '../src/db/repositories/syncQueueRepository';
import { PreferencesRepository } from '../src/db/repositories/preferencesRepository';
import { AttachmentStorageService, FileBackend } from '../src/storage/attachmentStorage';

class NodeDiskFileBackend implements FileBackend {
  constructor(private readonly rootDir: string) {}

  private resolveSafe(relativePath: string): string {
    return path.join(this.rootDir, relativePath);
  }

  async writeBase64File(relativePath: string, base64Data: string): Promise<void> {
    const full = this.resolveSafe(relativePath);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, Buffer.from(base64Data, 'base64'));
  }

  async readBase64File(relativePath: string): Promise<string> {
    const buf = await fs.readFile(this.resolveSafe(relativePath));
    return buf.toString('base64');
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      await fs.access(this.resolveSafe(relativePath));
      return true;
    } catch {
      return false;
    }
  }

  async deleteFile(relativePath: string): Promise<void> {
    try {
      await fs.unlink(this.resolveSafe(relativePath));
    } catch (err: any) {
      if (err?.code !== 'ENOENT') throw err;
    }
  }

  async renameFile(fromPath: string, toPath: string): Promise<void> {
    const fromFull = this.resolveSafe(fromPath);
    const toFull = this.resolveSafe(toPath);
    await fs.mkdir(path.dirname(toFull), { recursive: true });
    await fs.rename(fromFull, toFull);
  }
}

async function createTempEnv() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'civic-ai-phase1-'));
  const dbPath = path.join(dir, 'civic_ai.db');
  const filesDir = path.join(dir, 'files');
  await fs.mkdir(filesDir, { recursive: true });
  return { dir, dbPath, filesDir };
}

test('1. Database initialization, schema creation, and v1 -> v2 migration', async () => {
  const { dir, dbPath } = await createTempEnv();
  try {
    // Step A: Initialize at v1
    const db1 = new DatabaseManager();
    const initV1 = await db1.initialize(new NodeSqliteAdapter(dbPath), 1);
    assert.equal(initV1.previousVersion, 0);
    assert.equal(initV1.currentVersion, 1);
    assert.deepEqual(initV1.appliedVersions, [1]);

    // Insert a v1 complaint before migrating to v2
    const adapterV1 = db1.getAdapter();
    const now = Date.now();
    await adapterV1.run(
      `INSERT INTO complaints (
        id, reference_id, citizen_id, title, description, category, priority,
        latitude, longitude, address, local_status, server_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'c-v1',
        'LOC-TN-20261212-AAAAAAAA',
        null,
        'Broken water pipe',
        'Leakage near main junction',
        'Water Supply',
        'HIGH',
        13.0827,
        80.2707,
        'Anna Nagar, Chennai',
        'SAVED_LOCALLY',
        'NOT_SUBMITTED',
        now,
        now,
      ]
    );
    await db1.close();

    // Step B: Reopen and migrate v1 -> v2
    const db2 = new DatabaseManager();
    const initV2 = await db2.initialize(new NodeSqliteAdapter(dbPath), LATEST_SCHEMA_VERSION);
    assert.equal(initV2.previousVersion, 1);
    assert.equal(initV2.currentVersion, LATEST_SCHEMA_VERSION);
    assert.deepEqual(initV2.appliedVersions, [2]);

    const rows = await db2.getAdapter().query<{ id: string; official_ack_number: string | null }>(
      `SELECT id, official_ack_number FROM complaints WHERE id = 'c-v1'`
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].official_ack_number, null);

    await db2.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('2. CRUD, status history, sync queue, preferences, and restart persistence', async () => {
  const { dir, dbPath, filesDir } = await createTempEnv();
  try {
    const storage = new AttachmentStorageService(new NodeDiskFileBackend(filesDir));
    const db1 = new DatabaseManager();
    await db1.initialize(new NodeSqliteAdapter(dbPath));
    const adapter1 = db1.getAdapter();

    const citizenRepo = new CitizenRepository(adapter1);
    const complaintRepo = new ComplaintRepository(adapter1, storage);
    const syncRepo = new SyncQueueRepository(adapter1);
    const prefsRepo = new PreferencesRepository(adapter1);

    const citizen = await citizenRepo.create({
      name: 'Arun Kumar',
      phone: '+919876543210',
      email: 'arun@example.org',
    });

    const created = await complaintRepo.create({
      citizen_id: citizen.id,
      title: 'Streetlight outage on 2nd Cross',
      description: 'Three consecutive streetlights are non-functional.',
      category: 'Electrical',
      priority: 'MEDIUM',
      latitude: 13.085,
      longitude: 80.21,
      address: '2nd Cross Street, Chennai',
      queueForSync: true,
    });

    assert.match(created.reference_id, /^LOC-TN-\d{8}-[A-F0-9]{8}$/);
    assert.equal(created.local_status, 'QUEUED_FOR_SYNC');
    assert.equal(created.server_status, 'NOT_SUBMITTED');
    assert.equal(created.official_ack_number, null);

    await complaintRepo.updateStatus(created.id, {
      local_status: 'SYNC_FAILED',
      remarks: 'No network connectivity during sync attempt.',
    });
    await prefsRepo.set('language', 'ta');
    assert.equal(await syncRepo.countPending(), 1);

    // Simulate app/device restart
    await db1.close();

    const db2 = new DatabaseManager();
    await db2.initialize(new NodeSqliteAdapter(dbPath));
    const adapter2 = db2.getAdapter();
    const complaintRepo2 = new ComplaintRepository(adapter2, storage);
    const prefsRepo2 = new PreferencesRepository(adapter2);
    const syncRepo2 = new SyncQueueRepository(adapter2);

    const persisted = await complaintRepo2.findByReferenceId(created.reference_id);
    assert.ok(persisted);
    assert.equal(persisted.local_status, 'SYNC_FAILED');

    const history = await complaintRepo2.getStatusHistory(created.id);
    assert.equal(history.length, 2);
    assert.equal(await prefsRepo2.get('language'), 'ta');
    assert.equal(await syncRepo2.countPending(), 1);

    await db2.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('3. Duplicate reference ID, invalid input, FK constraint, and transaction rollback', async () => {
  const { dir, dbPath, filesDir } = await createTempEnv();
  try {
    const storage = new AttachmentStorageService(new NodeDiskFileBackend(filesDir));
    const db = new DatabaseManager();
    await db.initialize(new NodeSqliteAdapter(dbPath));
    const adapter = db.getAdapter();

    const complaintRepo = new ComplaintRepository(adapter, storage);
    const attachmentRepo = new AttachmentRepository(adapter, storage);

    // Invalid input
    await assert.rejects(
      () =>
        complaintRepo.create({
          title: '   ',
          description: 'Valid description',
          category: 'Road',
          priority: 'HIGH',
          latitude: 13.0,
          longitude: 80.2,
          address: 'Chennai',
        }),
      (err: unknown) => err instanceof DatabaseError && err.code === 'DB_INVALID_INPUT'
    );

    // Duplicate reference_id
    const fixedRef = 'LOC-TN-20261212-11223344';
    await complaintRepo.create({
      reference_id: fixedRef,
      title: 'Pothole near bus stop',
      description: 'Deep pothole',
      category: 'Road Damage',
      priority: 'HIGH',
      latitude: 13.08,
      longitude: 80.27,
      address: 'Chennai',
    });

    await assert.rejects(
      () =>
        complaintRepo.create({
          reference_id: fixedRef,
          title: 'Duplicate attempt',
          description: 'Should fail unique constraint',
          category: 'Road Damage',
          priority: 'HIGH',
          latitude: 13.08,
          longitude: 80.27,
          address: 'Chennai',
        }),
      (err: unknown) => err instanceof DatabaseError && err.code === 'DB_DUPLICATE_REFERENCE'
    );

    // FK violation on attachment + verify orphan file is cleaned up
    const sampleBase64 = Buffer.from('fake-jpeg-bytes').toString('base64');
    await assert.rejects(
      () => attachmentRepo.addImageAttachment('non-existent-complaint-id', sampleBase64, 'image/jpeg'),
      (err: unknown) => err instanceof DatabaseError && err.code === 'DB_FOREIGN_KEY_VIOLATION'
    );
    const attachmentDirEntries = await fs.readdir(filesDir);
    // Ensure no orphan file remains in non-existent-complaint-id
    const orphanDir = path.join(filesDir, 'civic_attachments', 'non-existent-complaint-id');
    const orphanExists = await fs
      .readdir(orphanDir)
      .then((items) => items.length > 0)
      .catch(() => false);
    assert.equal(orphanExists, false, `Unexpected orphan files in ${attachmentDirEntries.join(',')}`);

    // Transaction rollback
    await assert.rejects(() =>
      adapter.transaction(async () => {
        await adapter.run(
          `INSERT INTO user_preferences (key, value, updated_at) VALUES (?, ?, ?)`,
          ['rollback_test', 'should_not_persist', Date.now()]
        );
        throw new Error('Simulated failure mid-transaction');
      })
    );
    const prefs = new PreferencesRepository(adapter);
    assert.equal(await prefs.get('rollback_test'), null);

    await db.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('4. Attachment storage lifecycle, MIME validation, missing file safety, and cascade delete', async () => {
  const { dir, dbPath, filesDir } = await createTempEnv();
  try {
    const backend = new NodeDiskFileBackend(filesDir);
    const storage = new AttachmentStorageService(backend);
    const db = new DatabaseManager();
    await db.initialize(new NodeSqliteAdapter(dbPath));
    const adapter = db.getAdapter();

    const complaintRepo = new ComplaintRepository(adapter, storage);
    const attachmentRepo = new AttachmentRepository(adapter, storage);

    const complaint = await complaintRepo.create({
      title: 'Drainage overflow',
      description: 'Overflowing manhole',
      category: 'Drainage',
      priority: 'CRITICAL',
      latitude: 13.05,
      longitude: 80.25,
      address: 'T. Nagar, Chennai',
    });

    const samplePayload = Buffer.from('valid-png-image-payload').toString('base64');
    const att = await attachmentRepo.addImageAttachment(
      complaint.id,
      `data:image/png;base64,${samplePayload}`
    );
    assert.equal(att.mime_type, 'image/png');
    assert.equal(await storage.exists(att.file_path), true);

    const readOk = await attachmentRepo.readAttachmentFile(att.id);
    assert.equal(readOk.exists, true);

    // Invalid MIME rejection
    await assert.rejects(
      () => attachmentRepo.addImageAttachment(complaint.id, samplePayload, 'application/pdf'),
      (err: unknown) => err instanceof StorageError && err.code === 'STORAGE_INVALID_MIME'
    );

    // Missing file safe handling
    await backend.deleteFile(att.file_path);
    const readMissing = await attachmentRepo.readAttachmentFile(att.id);
    assert.equal(readMissing.exists, false);

    // Re-add attachment and verify complaint delete removes file
    const att2 = await attachmentRepo.addImageAttachment(complaint.id, samplePayload, 'image/jpeg');
    assert.equal(await storage.exists(att2.file_path), true);
    const deleted = await complaintRepo.delete(complaint.id);
    assert.equal(deleted, true);
    assert.equal(await storage.exists(att2.file_path), false);

    await db.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('5. Corrupt database handling and backup/recovery', async () => {
  const { dir, dbPath } = await createTempEnv();
  try {
    // Corrupt DB test
    const corruptPath = path.join(dir, 'corrupt.db');
    await fs.writeFile(corruptPath, Buffer.from('THIS IS NOT A VALID SQLITE DATABASE FILE'));
    const corruptDb = new DatabaseManager();
    await assert.rejects(
      () => corruptDb.initialize(new NodeSqliteAdapter(corruptPath)),
      (err: unknown) => err instanceof DatabaseError && err.code === 'DB_CORRUPT_OR_UNREADABLE'
    );

    // Backup & recovery test
    const db = new DatabaseManager();
    await db.initialize(new NodeSqliteAdapter(dbPath));
    const complaintRepo = new ComplaintRepository(db.getAdapter());
    const saved = await complaintRepo.create({
      title: 'Backup test issue',
      description: 'Verifying SQLite backup recovery',
      category: 'Sanitation',
      priority: 'LOW',
      latitude: 13.1,
      longitude: 80.2,
      address: 'Chennai',
    });

    const backupPath = path.join(dir, 'civic_ai_backup.db');
    await db.backup(backupPath);
    await db.close();

    const recoveredDb = new DatabaseManager();
    await recoveredDb.initialize(new NodeSqliteAdapter(backupPath));
    const recoveredRepo = new ComplaintRepository(recoveredDb.getAdapter());
    const recovered = await recoveredRepo.findByReferenceId(saved.reference_id);
    assert.ok(recovered);
    assert.equal(recovered.title, 'Backup test issue');
    await recoveredDb.close();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
