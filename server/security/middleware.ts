import type { NextFunction, Request, Response } from 'express';
import { AuthTokenPayload, verifyAuthToken } from './authToken';

export interface AuthenticatedRequest extends Request {
  auth?: AuthTokenPayload;
}

export function createCorsMiddleware(allowedOriginsRaw?: string) {
  const allowed = (allowedOriginsRaw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowed.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,Idempotency-Key');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  };
}

export function createRateLimiter(options: { windowMs: number; maxRequests: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = hits.get(ip);

    if (!existing || now > existing.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    existing.count += 1;
    if (existing.count > options.maxRequests) {
      res.status(429).json({
        success: false,
        error: 'Rate limit exceeded. Please retry later.',
      });
      return;
    }
    next();
  };
}

export function requireAuth(getSecret: () => string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authentication required (Bearer token missing).' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const payload = verifyAuthToken(token, getSecret());
    if (!payload) {
      res.status(401).json({ success: false, error: 'Invalid or expired authentication token.' });
      return;
    }
    req.auth = payload;
    next();
  };
}

export function requireRole(...allowedRoles: Array<'citizen' | 'official' | 'admin'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ success: false, error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.auth.role)) {
      res.status(403).json({
        success: false,
        error: `Forbidden: requires role ${allowedRoles.join(' or ')}.`,
      });
      return;
    }
    next();
  };
}

export const ALLOWED_ATTACHMENT_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_SERVER_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export function validateAttachmentPayload(input: {
  mime_type?: unknown;
  file_size?: unknown;
  storage_key?: unknown;
  sha256_checksum?: unknown;
}): { valid: true } | { valid: false; error: string } {
  if (typeof input.mime_type !== 'string' || !ALLOWED_ATTACHMENT_MIMES.has(input.mime_type)) {
    return { valid: false, error: 'Invalid mime_type. Allowed: image/jpeg, image/png, image/webp.' };
  }
  if (
    typeof input.file_size !== 'number' ||
    !Number.isInteger(input.file_size) ||
    input.file_size <= 0 ||
    input.file_size > MAX_SERVER_ATTACHMENT_BYTES
  ) {
    return { valid: false, error: 'Invalid file_size (must be 1 byte to 10 MB).' };
  }
  if (typeof input.storage_key !== 'string' || input.storage_key.trim().length === 0) {
    return { valid: false, error: 'storage_key is required.' };
  }
  if (typeof input.sha256_checksum !== 'string' || !/^[a-f0-9]{64}$/i.test(input.sha256_checksum)) {
    return { valid: false, error: 'sha256_checksum must be a 64-character hex string.' };
  }
  return { valid: true };
}
