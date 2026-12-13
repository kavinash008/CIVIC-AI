import { Directory, Filesystem } from '@capacitor/filesystem';
import { StorageError } from '../db/errors';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export interface FileBackend {
  writeBase64File(relativePath: string, base64Data: string): Promise<void>;
  readBase64File(relativePath: string): Promise<string>;
  exists(relativePath: string): Promise<boolean>;
  deleteFile(relativePath: string): Promise<void>;
  renameFile(fromPath: string, toPath: string): Promise<void>;
}

/**
 * Native / Capacitor Filesystem backend storing files in app-private Directory.Data.
 */
export class CapacitorFileBackend implements FileBackend {
  async writeBase64File(relativePath: string, base64Data: string): Promise<void> {
    await Filesystem.writeFile({
      path: relativePath,
      data: base64Data,
      directory: Directory.Data,
      recursive: true,
    });
  }

  async readBase64File(relativePath: string): Promise<string> {
    const result = await Filesystem.readFile({
      path: relativePath,
      directory: Directory.Data,
    });
    if (typeof result.data === 'string') {
      return result.data;
    }
    throw new StorageError('STORAGE_FILE_MISSING', `Unexpected binary blob format for ${relativePath}`);
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      await Filesystem.stat({
        path: relativePath,
        directory: Directory.Data,
      });
      return true;
    } catch {
      return false;
    }
  }

  async deleteFile(relativePath: string): Promise<void> {
    try {
      await Filesystem.deleteFile({
        path: relativePath,
        directory: Directory.Data,
      });
    } catch {
      // Safe no-op if file is already missing
    }
  }

  async renameFile(fromPath: string, toPath: string): Promise<void> {
    await Filesystem.rename({
      from: fromPath,
      to: toPath,
      directory: Directory.Data,
      toDirectory: Directory.Data,
    });
  }
}

export interface StoredAttachmentResult {
  filePath: string;
  mimeType: string;
  fileSize: number;
  checksum: string;
}

function stripDataUrlPrefix(input: string): { cleanBase64: string; detectedMime?: string } {
  const match = input.match(/^data:([^;]+);base64,(.*)$/s);
  if (match) {
    return { detectedMime: match[1].toLowerCase(), cleanBase64: match[2].trim() };
  }
  return { cleanBase64: input.trim() };
}

function estimateBase64ByteSize(cleanBase64: string): number {
  const len = cleanBase64.length;
  if (len === 0) return 0;
  const padding = cleanBase64.endsWith('==') ? 2 : cleanBase64.endsWith('=') ? 1 : 0;
  return Math.floor((len * 3) / 4) - padding;
}

function computeSimpleChecksum(data: string): string {
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) {
    hash ^= data.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'bin';
  }
}

/**
 * Manages attachment files separately from SQLite.
 * Uses atomic temp-file writes to safely handle interrupted uploads.
 */
export class AttachmentStorageService {
  constructor(private readonly backend: FileBackend = new CapacitorFileBackend()) {}

  async saveImageAttachment(
    complaintId: string,
    attachmentId: string,
    base64OrDataUrl: string,
    declaredMimeType?: string
  ): Promise<StoredAttachmentResult> {
    const { cleanBase64, detectedMime } = stripDataUrlPrefix(base64OrDataUrl);
    const mimeType = (declaredMimeType || detectedMime || '').toLowerCase();

    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      throw new StorageError(
        'STORAGE_INVALID_MIME',
        `Unsupported attachment MIME type "${mimeType || 'unknown'}". Allowed: image/jpeg, image/png, image/webp.`
      );
    }

    const fileSize = estimateBase64ByteSize(cleanBase64);
    if (fileSize <= 0) {
      throw new StorageError('STORAGE_EMPTY_FILE', 'Attachment data is empty.');
    }
    if (fileSize > MAX_ATTACHMENT_BYTES) {
      throw new StorageError(
        'STORAGE_FILE_TOO_LARGE',
        `Attachment size (${fileSize} bytes) exceeds maximum allowed (${MAX_ATTACHMENT_BYTES} bytes).`
      );
    }

    const ext = extensionForMime(mimeType);
    const safeComplaintId = complaintId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeAttachmentId = attachmentId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const finalPath = `civic_attachments/${safeComplaintId}/${safeAttachmentId}.${ext}`;
    const tempPath = `${finalPath}.tmp`;

    try {
      await this.backend.writeBase64File(tempPath, cleanBase64);
      await this.backend.renameFile(tempPath, finalPath);

      return {
        filePath: finalPath,
        mimeType,
        fileSize,
        checksum: computeSimpleChecksum(cleanBase64),
      };
    } catch (err) {
      // Clean up interrupted temp file if write/rename failed
      await this.backend.deleteFile(tempPath);
      throw new StorageError(
        'STORAGE_WRITE_FAILED',
        `Failed to persist attachment file at "${finalPath}": ${err instanceof Error ? err.message : String(err)}`,
        err
      );
    }
  }

  async readAttachment(
    filePath: string
  ): Promise<{ exists: true; base64Data: string } | { exists: false; error: string }> {
    const exists = await this.backend.exists(filePath);
    if (!exists) {
      return { exists: false, error: `Attachment file missing at path: ${filePath}` };
    }
    try {
      const base64Data = await this.backend.readBase64File(filePath);
      return { exists: true, base64Data };
    } catch (err) {
      return {
        exists: false,
        error: `Failed to read attachment at "${filePath}": ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  async exists(filePath: string): Promise<boolean> {
    return this.backend.exists(filePath);
  }

  async deleteAttachment(filePath: string): Promise<void> {
    try {
      await this.backend.deleteFile(filePath);
    } catch (err) {
      throw new StorageError(
        'STORAGE_DELETE_FAILED',
        `Failed to delete attachment at "${filePath}": ${err instanceof Error ? err.message : String(err)}`,
        err
      );
    }
  }
}
