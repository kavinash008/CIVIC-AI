# CIVIC AI – Phase 4 Backend Architecture & API v1 Specification

## 1. Existing `server.ts` Audit Summary
- **Legacy in-memory stores:** `civicIssuesStore`, `whatsappSessionsStore`, `adminSlaConfig`, `centralCategoryConfigs` (volatile; wiped on restart).
- **Authorization gaps in legacy `/api/*`:** Legacy routes trusted `req.body.role` and `req.body.department` directly without token verification, lacked rate limiting, lacked CORS allowlisting, and lacked idempotency keys.
- **Boundary:** All new persistent, authenticated, idempotent operations are implemented under `/api/v1/*` backed by `BackendStore` (`server/db/backendStore.ts`) with SQLite (`node:sqlite`) and PostgreSQL migration parity (`server/db/migrations/001_initial_postgres.sql`).

## 2. Database Architecture & PostgreSQL Evaluation (₹0 Budget)
- **Tables:** `schema_migrations`, `departments`, `users`, `complaints`, `complaint_attachments`, `complaint_status_history`, `sync_idempotency_records`, `sla_configs`, `audit_logs`.
- **PostgreSQL Evaluation:**
  - **Pros:** Multi-writer concurrency, ACID transactions, `JSONB` for SLA/audit metadata, row-level locking, standard backup/PITR.
  - **Cost & Hosting:** Self-hosted PostgreSQL 15+ or ₹0 free tiers (subject to provider limits/sleep policies; never assume permanent free tier). No paid cloud resources are provisioned in Phase 4.
  - **Migration Strategy:** `server/db/migrations/001_initial_postgres.sql` defines the exact PostgreSQL DDL. When `DB_PROVIDER=postgres` is set without `DATABASE_URL` or `pg` driver, `BackendStore` fails explicitly rather than silently falling back to in-memory storage.
  - **Attachments:** Production server storage must use object storage (e.g., S3-compatible / MinIO) referenced by `storage_key` + `sha256_checksum`, never ephemeral container disk or raw base64 in SQL.

## 3. Versioned API v1 Contract (`/api/v1`)
All authenticated routes require `Authorization: Bearer <token>` (HMAC-SHA256 signed via `AUTH_TOKEN_SECRET`).

| Method & Route | Auth / RBAC | Purpose & Idempotency / Conflict Rules |
|---|---|---|
| `GET /api/v1/health` | Public | Reports DB provider, persistence status, and configured integrations honestly. |
| `POST /api/v1/auth/register` | Public (Rate-limited) | Registers citizen with per-user salted `scrypt` password hash. |
| `POST /api/v1/auth/login` | Public (Rate-limited) | Verifies `scrypt` password hash; issues signed Bearer token. |
| `POST /api/v1/auth/otp/send` | Public | Returns `503` until real SMS OTP gateway is configured. |
| `POST /api/v1/auth/digilocker/callback` | Public | Returns `503` until official DigiLocker OAuth credentials are configured. |
| `POST /api/v1/complaints` | Citizen/Official/Admin | Requires `Idempotency-Key`. Durable transaction commits complaint, `official_ack_number`, status history, idempotency record, and audit log. Replays `200` on identical retry; `409` on hash mismatch or duplicate `(client_id, client_reference_id)`. |
| `POST /api/v1/complaints/sync` | Citizen/Official/Admin | Batch offline sync compatible with Phase 3 `sync_queue`. Per-item durable commit and conflict reporting. |
| `GET /api/v1/complaints` | Citizen (own) / Official (dept) / Admin (all) | Scopes results by authenticated role & jurisdiction. |
| `GET /api/v1/complaints/:id` | Owner / Official / Admin | Returns complaint + attachment metadata (`403` for other citizens). |
| `PATCH /api/v1/complaints/:id/status` | Official (dept-matched) / Admin | Requires `expected_version`. Returns `409 Conflict` if stale; `403` if jurisdiction mismatches. |
| `POST /api/v1/complaints/:id/attachments` | Owner / Official / Admin | Validates `mime_type` (`image/jpeg|png|webp`), `file_size` (`1..10MB`), `storage_key`, `sha256_checksum`. |
| `GET /api/v1/analytics/departments` | Public | Aggregates real persisted `complaints` rows only (zero fabricated metrics). |
| `GET /api/v1/audit-logs` | Admin only | Returns immutable `audit_logs` records (`403` for citizen/official). |
