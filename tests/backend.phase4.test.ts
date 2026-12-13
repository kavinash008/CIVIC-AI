import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { BackendPersistenceError, BackendStore } from '../server/db/backendStore';
import { createV1Router } from '../server/routes/v1Router';
import { hashPassword } from '../server/security/password';
import { signAuthToken } from '../server/security/authToken';

const TEST_SECRET = 'phase4-test-secret-key-minimum-32-chars';

async function startTestServer(dbPath: string) {
  const store = new BackendStore({ provider: 'sqlite', sqlitePath: dbPath });
  const app = express();
  app.use(express.json());
  app.use('/api/v1', createV1Router(store, { getAuthSecret: () => TEST_SECRET }));

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;

  return { store, server, baseUrl };
}

test('1. PostgreSQL config fails explicitly without DATABASE_URL (no silent in-memory fallback)', () => {
  assert.throws(
    () => new BackendStore({ provider: 'postgres', databaseUrl: '' }),
    (err: unknown) => err instanceof BackendPersistenceError && err.code === 'CONFIG_ERROR'
  );
});

test('2. Auth, RBAC, input validation, idempotency, duplicate prevention, and sync conflicts', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'civic-ai-p4-'));
  const dbPath = path.join(dir, 'server.db');
  const { store, server, baseUrl } = await startTestServer(dbPath);

  try {
    // Seed departments & official/admin users for RBAC tests
    store.createDepartment({ id: 'dept-roads', name: 'Roads', short_code: 'ROAD' });
    store.createDepartment({ id: 'dept-water', name: 'Water', short_code: 'WATR' });

    const roadsOfficer = store.createUser({
      name: 'Officer A',
      email: 'officer.roads@example.org',
      password_hash: hashPassword('StrongPass!123'),
      role: 'official',
      department_id: 'dept-roads',
    });
    const adminUser = store.createUser({
      name: 'Admin User',
      email: 'admin@example.org',
      password_hash: hashPassword('AdminPass!123'),
      role: 'admin',
    });

    const roadsToken = signAuthToken(
      { sub: roadsOfficer.id, role: 'official', departmentId: 'dept-roads', name: roadsOfficer.name },
      TEST_SECRET
    );
    const adminToken = signAuthToken(
      { sub: adminUser.id, role: 'admin', departmentId: null, name: adminUser.name },
      TEST_SECRET
    );

    // 2a. Register citizen 1 and citizen 2
    const reg1 = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Citizen One',
        email: 'citizen1@example.org',
        password: 'CitizenPass!123',
      }),
    });
    assert.equal(reg1.status, 201);
    const reg1Json = (await reg1.json()) as any;
    const citizen1Token = reg1Json.token as string;

    const reg2 = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Citizen Two',
        email: 'citizen2@example.org',
        password: 'CitizenPass!456',
      }),
    });
    assert.equal(reg2.status, 201);
    const citizen2Token = ((await reg2.json()) as any).token as string;

    // 2b. Unconfigured OTP/DigiLocker return 503
    const otpRes = await fetch(`${baseUrl}/auth/otp/send`, { method: 'POST' });
    assert.equal(otpRes.status, 503);
    const dlRes = await fetch(`${baseUrl}/auth/digilocker/callback`, { method: 'POST' });
    assert.equal(dlRes.status, 503);

    // 2c. Unauthenticated complaint creation -> 401
    const unauthRes = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(unauthRes.status, 401);

    // 2d. Invalid input -> 400
    const badInput = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
        'Idempotency-Key': 'idem-bad-1',
      },
      body: JSON.stringify({
        client_id: 'dev-1',
        client_reference_id: 'LOC-TN-20261212-00000001',
        title: '',
        description: 'Desc',
        category: 'Road',
        priority: 'HIGH',
        latitude: 13.08,
        longitude: 80.27,
      }),
    });
    assert.equal(badInput.status, 400);

    // 2e. Valid idempotent complaint creation -> 201
    const validPayload = {
      client_id: 'dev-1',
      client_reference_id: 'LOC-TN-20261212-AAAA1111',
      department_id: 'dept-roads',
      title: 'Deep pothole on arterial road',
      description: 'Asphalt crater near bus stop',
      category: 'Road Damage',
      priority: 'HIGH',
      latitude: 13.0827,
      longitude: 80.2707,
      address: 'Anna Nagar, Chennai',
    };

    const create1 = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
        'Idempotency-Key': 'idem-key-1',
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(create1.status, 201);
    const created1Json = (await create1.json()) as any;
    const complaintId = created1Json.complaint.id as string;
    const ackNum = created1Json.complaint.official_ack_number as string;
    assert.match(ackNum, /^TN-CIV-\d{4}-[A-F0-9]{8}$/);

    // 2f. Replay with identical Idempotency-Key -> 200 idempotentReplay: true, same ack
    const replay = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
        'Idempotency-Key': 'idem-key-1',
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(replay.status, 200);
    const replayJson = (await replay.json()) as any;
    assert.equal(replayJson.idempotentReplay, true);
    assert.equal(replayJson.complaint.official_ack_number, ackNum);

    // 2g. Same Idempotency-Key with DIFFERENT payload -> 409 Conflict
    const mismatch = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
        'Idempotency-Key': 'idem-key-1',
      },
      body: JSON.stringify({ ...validPayload, title: 'Different title' }),
    });
    assert.equal(mismatch.status, 409);

    // 2h. Different Idempotency-Key but same (client_id, client_reference_id) -> 409 Duplicate
    const dupClientRef = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
        'Idempotency-Key': 'idem-key-2',
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(dupClientRef.status, 409);

    // 2i. Citizen 2 cannot view Citizen 1's complaint -> 403
    const crossCitizen = await fetch(`${baseUrl}/complaints/${complaintId}`, {
      headers: { Authorization: `Bearer ${citizen2Token}` },
    });
    assert.equal(crossCitizen.status, 403);

    // 2j. Citizen cannot update status -> 403; Citizen cannot read audit logs -> 403
    const citizenStatusAttempt = await fetch(`${baseUrl}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
      },
      body: JSON.stringify({ new_status: 'ACKNOWLEDGED', expected_version: 1 }),
    });
    assert.equal(citizenStatusAttempt.status, 403);

    const citizenAuditAttempt = await fetch(`${baseUrl}/audit-logs`, {
      headers: { Authorization: `Bearer ${citizen1Token}` },
    });
    assert.equal(citizenAuditAttempt.status, 403);

    // 2k. Officer updates status with valid version=1 -> 200, version becomes 2
    const officerUpdate = await fetch(`${baseUrl}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${roadsToken}`,
      },
      body: JSON.stringify({
        new_status: 'ACKNOWLEDGED',
        expected_version: 1,
        remarks: 'Inspection scheduled',
      }),
    });
    assert.equal(officerUpdate.status, 200);
    const updatedJson = (await officerUpdate.json()) as any;
    assert.equal(updatedJson.complaint.version, 2);

    // 2l. Stale version=1 -> 409 Conflict
    const staleUpdate = await fetch(`${baseUrl}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${roadsToken}`,
      },
      body: JSON.stringify({ new_status: 'IN_PROGRESS', expected_version: 1 }),
    });
    assert.equal(staleUpdate.status, 409);

    // 2m. Attachment validation: bad MIME -> 400; valid -> 201
    const badAtt = await fetch(`${baseUrl}/complaints/${complaintId}/attachments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
      },
      body: JSON.stringify({
        storage_key: 'uploads/bad.pdf',
        mime_type: 'application/pdf',
        file_size: 1024,
        sha256_checksum: 'a'.repeat(64),
      }),
    });
    assert.equal(badAtt.status, 400);

    const goodAtt = await fetch(`${baseUrl}/complaints/${complaintId}/attachments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
      },
      body: JSON.stringify({
        storage_key: 'uploads/photo1.jpg',
        mime_type: 'image/jpeg',
        file_size: 20480,
        sha256_checksum: 'b'.repeat(64),
      }),
    });
    assert.equal(goodAtt.status, 201);

    // 2n. Admin audit logs -> 200
    const auditRes = await fetch(`${baseUrl}/audit-logs`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(auditRes.status, 200);
    const auditJson = (await auditRes.json()) as any;
    assert.ok(auditJson.logs.length >= 3);

    // 2o. Batch sync endpoint
    const syncRes = await fetch(`${baseUrl}/complaints/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizen1Token}`,
      },
      body: JSON.stringify({
        items: [
          { ...validPayload, idempotency_key: 'idem-key-1' }, // already synced
          {
            client_id: 'dev-1',
            client_reference_id: 'LOC-TN-20261212-BBBB2222',
            title: 'Water leakage',
            description: 'Pipe burst',
            category: 'Water',
            priority: 'CRITICAL',
            latitude: 13.07,
            longitude: 80.25,
            address: 'Kilpauk',
          },
        ],
      }),
    });
    assert.equal(syncRes.status, 200);
    const syncJson = (await syncRes.json()) as any;
    assert.equal(syncJson.results[0].status, 'already_synced');
    assert.equal(syncJson.results[1].status, 'created');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    store.close();
  }

  // 3. Server restart persistence check
  const reopened = await startTestServer(dbPath);
  try {
    const persisted = reopened.store.getComplaintByClientReference('LOC-TN-20261212-AAAA1111');
    assert.ok(persisted);
    assert.equal(persisted.server_status, 'ACKNOWLEDGED');
    assert.equal(persisted.version, 2);
  } finally {
    await new Promise<void>((resolve) => reopened.server.close(() => resolve()));
    reopened.store.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});
