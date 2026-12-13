export type DatabaseErrorCode =
  | 'DB_INIT_FAILED'
  | 'DB_MIGRATION_FAILED'
  | 'DB_CONSTRAINT_VIOLATION'
  | 'DB_DUPLICATE_REFERENCE'
  | 'DB_FOREIGN_KEY_VIOLATION'
  | 'DB_TRANSACTION_FAILED'
  | 'DB_CORRUPT_OR_UNREADABLE'
  | 'DB_NOT_FOUND'
  | 'DB_INVALID_INPUT';

export class DatabaseError extends Error {
  public readonly code: DatabaseErrorCode;
  public readonly cause?: unknown;

  constructor(code: DatabaseErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'DatabaseError';
    this.code = code;
    this.cause = cause;
  }
}

export type StorageErrorCode =
  | 'STORAGE_INVALID_MIME'
  | 'STORAGE_FILE_TOO_LARGE'
  | 'STORAGE_EMPTY_FILE'
  | 'STORAGE_WRITE_FAILED'
  | 'STORAGE_FILE_MISSING'
  | 'STORAGE_DELETE_FAILED';

export class StorageError extends Error {
  public readonly code: StorageErrorCode;
  public readonly cause?: unknown;

  constructor(code: StorageErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.cause = cause;
  }
}

/**
 * Maps low-level SQLite / adapter exceptions into typed DatabaseError instances.
 */
export function mapSqliteError(err: unknown, fallbackMessage = 'Database operation failed'): DatabaseError {
  if (err instanceof DatabaseError) {
    return err;
  }

  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (
    lower.includes('database disk image is malformed') ||
    lower.includes('file is not a database') ||
    lower.includes('sqlite_corrupt') ||
    lower.includes('sqlite_notadb')
  ) {
    return new DatabaseError('DB_CORRUPT_OR_UNREADABLE', `Database file is corrupt or unreadable: ${msg}`, err);
  }

  if (lower.includes('unique constraint failed') && lower.includes('reference_id')) {
    return new DatabaseError('DB_DUPLICATE_REFERENCE', `Duplicate complaint reference ID: ${msg}`, err);
  }

  if (lower.includes('foreign key constraint failed')) {
    return new DatabaseError('DB_FOREIGN_KEY_VIOLATION', `Foreign key constraint violation: ${msg}`, err);
  }

  if (lower.includes('constraint failed') || lower.includes('check constraint')) {
    return new DatabaseError('DB_CONSTRAINT_VIOLATION', `Constraint violation: ${msg}`, err);
  }

  return new DatabaseError('DB_TRANSACTION_FAILED', `${fallbackMessage}: ${msg}`, err);
}
