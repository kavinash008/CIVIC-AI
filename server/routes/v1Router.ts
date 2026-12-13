import express from 'express';
import {
  BackendPersistenceError,
  BackendStore,
  ServerComplaintStatus,
} from '../db/backendStore';
import { signAuthToken } from '../security/authToken';
import {
  AuthenticatedRequest,
  createRateLimiter,
  requireAuth,
  requireRole,
  validateAttachmentPayload,
} from '../security/middleware';
import { hashPassword, verifyPassword } from '../security/password';

const VALID_PRIORITIES = new Set(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
const VALID_SERVER_STATUSES = new Set<ServerComplaintStatus>([
  'SUBMITTED',
  'ACKNOWLEDGED',
  'IN_PROGRESS',
  'RESOLVED_VERIFIED',
  'REJECTED',
]);

function mapBackendError(err: unknown, res: express.Response): void {
  if (err instanceof BackendPersistenceError) {
    const statusMap: Record<BackendPersistenceError['code'], number> = {
      VALIDATION: 400,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
      DUPLICATE: 409,
      CONFIG_ERROR: 500,
    };
    res.status(statusMap[err.code]).json({ success: false, code: err.code, error: err.message });
    return;
  }
  res.status(500).json({
    success: false,
    error: err instanceof Error ? err.message : 'Internal server error',
  });
}

function validateComplaintBody(body: any): { valid: true } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'JSON request body is required.' };
  }
  if (typeof body.client_id !== 'string' || !body.client_id.trim()) {
    return { valid: false, error: 'client_id is required.' };
  }
  if (typeof body.client_reference_id !== 'string' || !body.client_reference_id.trim()) {
    return { valid: false, error: 'client_reference_id is required.' };
  }
  if (typeof body.title !== 'string' || !body.title.trim()) {
    return { valid: false, error: 'title is required.' };
  }
  if (typeof body.description !== 'string' || !body.description.trim()) {
    return { valid: false, error: 'description is required.' };
  }
  if (typeof body.category !== 'string' || !body.category.trim()) {
    return { valid: false, error: 'category is required.' };
  }
  if (typeof body.priority !== 'string' || !VALID_PRIORITIES.has(body.priority)) {
    return { valid: false, error: 'priority must be CRITICAL, HIGH, MEDIUM, or LOW.' };
  }
  if (typeof body.latitude !== 'number' || !Number.isFinite(body.latitude) || body.latitude < -90 || body.latitude > 90) {
    return { valid: false, error: 'latitude must be a valid number between -90 and 90.' };
  }
  if (typeof body.longitude !== 'number' || !Number.isFinite(body.longitude) || body.longitude < -180 || body.longitude > 180) {
    return { valid: false, error: 'longitude must be a valid number between -180 and 180.' };
  }
  return { valid: true };
}

export function createV1Router(
  store: BackendStore,
  options: { getAuthSecret: () => string }
): express.Router {
  const router = express.Router();
  const authLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20 });
  const writeLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 60 });
  const authenticate = requireAuth(options.getAuthSecret);

  router.get('/health', (_req, res) => {
    res.json({
      success: true,
      apiVersion: 'v1',
      database: {
        provider: store.provider,
        persistent: store.dbPath !== ':memory:',
      },
      integrations: {
        geminiConfigured: Boolean(
          process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
        ),
        otpGatewayConfigured: false,
        digilockerConfigured: false,
        governmentPortalConfigured: false,
      },
    });
  });

  // Citizen self-registration (real scrypt password hash, no fake OTP/DigiLocker)
  router.post('/auth/register', authLimiter, (req, res) => {
    try {
      const { name, email, phone, password } = req.body || {};
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ success: false, error: 'name is required.' });
        return;
      }
      if (!email && !phone) {
        res.status(400).json({ success: false, error: 'Either email or phone is required.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 8) {
        res.status(400).json({ success: false, error: 'Password must be at least 8 characters.' });
        return;
      }

      const user = store.createUser({
        name,
        email: email || null,
        phone: phone || null,
        password_hash: hashPassword(password),
        role: 'citizen',
      });

      const token = signAuthToken(
        { sub: user.id, role: user.role, departmentId: user.department_id, name: user.name },
        options.getAuthSecret()
      );

      res.status(201).json({
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          department_id: user.department_id,
        },
      });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  router.post('/auth/login', authLimiter, (req, res) => {
    try {
      const { identifier, password } = req.body || {};
      if (typeof identifier !== 'string' || typeof password !== 'string') {
        res.status(400).json({ success: false, error: 'identifier and password are required.' });
        return;
      }

      const user = store.findUserByEmailOrPhone(identifier);
      if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
        res.status(401).json({ success: false, error: 'Invalid credentials.' });
        return;
      }

      const token = signAuthToken(
        { sub: user.id, role: user.role, departmentId: user.department_id, name: user.name },
        options.getAuthSecret()
      );

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          department_id: user.department_id,
        },
      });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  router.post('/auth/otp/send', (_req, res) => {
    res.status(503).json({
      success: false,
      error: 'SMS OTP gateway is not configured.',
    });
  });

  router.post('/auth/digilocker/callback', (_req, res) => {
    res.status(503).json({
      success: false,
      error: 'DigiLocker OAuth provider is not configured.',
    });
  });

  // Create single complaint (idempotent)
  router.post('/complaints', writeLimiter, authenticate, (req: AuthenticatedRequest, res) => {
    try {
      const check = validateComplaintBody(req.body);
      if (check.valid === false) {
        res.status(400).json({ success: false, error: check.error });
        return;
      }

      const idempotencyKey =
        (req.headers['idempotency-key'] as string | undefined)?.trim() ||
        (typeof req.body.idempotency_key === 'string' ? req.body.idempotency_key.trim() : '');

      if (!idempotencyKey) {
        res.status(400).json({ success: false, error: 'Idempotency-Key header or idempotency_key is required.' });
        return;
      }

      const result = store.createComplaintIdempotent(
        {
          client_id: req.body.client_id.trim(),
          client_reference_id: req.body.client_reference_id.trim(),
          idempotency_key: idempotencyKey,
          citizen_id: req.auth!.sub,
          department_id: typeof req.body.department_id === 'string' ? req.body.department_id : null,
          title: req.body.title,
          description: req.body.description,
          category: req.body.category,
          priority: req.body.priority,
          latitude: req.body.latitude,
          longitude: req.body.longitude,
          address: typeof req.body.address === 'string' ? req.body.address : '',
        },
        {
          userId: req.auth!.sub,
          role: req.auth!.role,
          ipAddress: req.ip || null,
        }
      );

      res.status(result.statusCode).json({
        success: true,
        idempotentReplay: !result.created,
        complaint: result.complaint,
      });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  // Batch offline sync endpoint compatible with Phase 3 local SQLite queue
  router.post('/complaints/sync', writeLimiter, authenticate, (req: AuthenticatedRequest, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : null;
    if (!items) {
      res.status(400).json({ success: false, error: 'items array is required.' });
      return;
    }

    const results = items.map((item: any) => {
      const check = validateComplaintBody(item);
      if (check.valid === false) {
        return {
          client_reference_id: item?.client_reference_id ?? null,
          status: 'error',
          code: 'VALIDATION',
          error: check.error,
        };
      }
      const idempotencyKey =
        typeof item.idempotency_key === 'string' && item.idempotency_key.trim()
          ? item.idempotency_key.trim()
          : `${item.client_id}:${item.client_reference_id}`;

      try {
        const created = store.createComplaintIdempotent(
          {
            client_id: item.client_id.trim(),
            client_reference_id: item.client_reference_id.trim(),
            idempotency_key: idempotencyKey,
            citizen_id: req.auth!.sub,
            department_id: typeof item.department_id === 'string' ? item.department_id : null,
            title: item.title,
            description: item.description,
            category: item.category,
            priority: item.priority,
            latitude: item.latitude,
            longitude: item.longitude,
            address: typeof item.address === 'string' ? item.address : '',
          },
          {
            userId: req.auth!.sub,
            role: req.auth!.role,
            ipAddress: req.ip || null,
          }
        );
        return {
          client_reference_id: item.client_reference_id,
          status: created.created ? 'created' : 'already_synced',
          complaint: created.complaint,
        };
      } catch (err) {
        if (err instanceof BackendPersistenceError) {
          return {
            client_reference_id: item.client_reference_id,
            status: 'conflict',
            code: err.code,
            error: err.message,
          };
        }
        return {
          client_reference_id: item.client_reference_id,
          status: 'error',
          error: err instanceof Error ? err.message : 'Sync failed',
        };
      }
    });

    res.json({ success: true, results });
  });

  router.get('/complaints', authenticate, (req: AuthenticatedRequest, res) => {
    try {
      const auth = req.auth!;
      const complaints =
        auth.role === 'citizen'
          ? store.listComplaints({ citizenId: auth.sub })
          : auth.role === 'official' && auth.departmentId
          ? store.listComplaints({ departmentId: auth.departmentId })
          : store.listComplaints();
      res.json({ success: true, complaints });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  router.get('/complaints/:id', authenticate, (req: AuthenticatedRequest, res) => {
    try {
      const complaint = store.getComplaintById(req.params.id);
      if (!complaint) {
        res.status(404).json({ success: false, error: 'Complaint not found.' });
        return;
      }
      if (req.auth!.role === 'citizen' && complaint.citizen_id !== req.auth!.sub) {
        res.status(403).json({ success: false, error: 'Forbidden: cannot access another citizen complaint.' });
        return;
      }
      const attachments = store.listAttachments(complaint.id);
      res.json({ success: true, complaint, attachments });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  router.patch(
    '/complaints/:id/status',
    writeLimiter,
    authenticate,
    requireRole('official', 'admin'),
    (req: AuthenticatedRequest, res) => {
      try {
        const { new_status, expected_version, remarks } = req.body || {};
        if (typeof new_status !== 'string' || !VALID_SERVER_STATUSES.has(new_status as ServerComplaintStatus)) {
          res.status(400).json({ success: false, error: 'Invalid new_status.' });
          return;
        }
        if (typeof expected_version !== 'number' || !Number.isInteger(expected_version) || expected_version < 1) {
          res.status(400).json({ success: false, error: 'expected_version (integer >= 1) is required.' });
          return;
        }

        const updated = store.updateComplaintStatus(
          req.params.id,
          {
            new_status: new_status as ServerComplaintStatus,
            expected_version,
            remarks: typeof remarks === 'string' ? remarks : undefined,
          },
          {
            userId: req.auth!.sub,
            role: req.auth!.role,
            departmentId: req.auth!.departmentId,
            ipAddress: req.ip || null,
          }
        );

        res.json({ success: true, complaint: updated });
      } catch (err) {
        mapBackendError(err, res);
      }
    }
  );

  router.post('/complaints/:id/attachments', writeLimiter, authenticate, (req: AuthenticatedRequest, res) => {
    try {
      const existing = store.getComplaintById(req.params.id);
      if (!existing) {
        res.status(404).json({ success: false, error: 'Complaint not found.' });
        return;
      }
      if (req.auth!.role === 'citizen' && existing.citizen_id !== req.auth!.sub) {
        res.status(403).json({ success: false, error: 'Forbidden: cannot attach files to another citizen complaint.' });
        return;
      }

      const check = validateAttachmentPayload(req.body || {});
      if (check.valid === false) {
        res.status(400).json({ success: false, error: check.error });
        return;
      }

      const attachment = store.addAttachment(
        req.params.id,
        {
          storage_key: req.body.storage_key,
          mime_type: req.body.mime_type,
          file_size: req.body.file_size,
          sha256_checksum: req.body.sha256_checksum,
        },
        {
          userId: req.auth!.sub,
          role: req.auth!.role,
          ipAddress: req.ip || null,
        }
      );

      res.status(201).json({ success: true, attachment });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  router.get('/analytics/departments', (_req, res) => {
    try {
      const analytics = store.getDepartmentAnalytics();
      res.json({ success: true, analytics });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  router.get('/audit-logs', authenticate, requireRole('admin'), (_req, res) => {
    try {
      const logs = store.listAuditLogs(100);
      res.json({ success: true, logs });
    } catch (err) {
      mapBackendError(err, res);
    }
  });

  return router;
}
