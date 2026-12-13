export type ComplaintPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type LocalComplaintStatus =
  | 'SAVED_LOCALLY'
  | 'QUEUED_FOR_SYNC'
  | 'SYNC_FAILED'
  | 'SYNCED_TO_BACKEND';

export type ServerComplaintStatus =
  | 'NOT_SUBMITTED'
  | 'SUBMITTED'
  | 'ACKNOWLEDGED'
  | 'IN_PROGRESS'
  | 'RESOLVED_VERIFIED'
  | 'REJECTED';

export type SyncEntityType = 'complaint' | 'attachment' | 'citizen';
export type SyncOperation = 'CREATE' | 'UPDATE' | 'DELETE';

export interface CitizenRecord {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  created_at: number;
  updated_at: number;
}

export interface ComplaintRecord {
  id: string;
  reference_id: string;
  citizen_id: string | null;
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  latitude: number;
  longitude: number;
  address: string;
  local_status: LocalComplaintStatus;
  server_status: ServerComplaintStatus;
  official_ack_number: string | null;
  created_at: number;
  updated_at: number;
}

export interface ComplaintAttachmentRecord {
  id: string;
  complaint_id: string;
  file_path: string;
  mime_type: string;
  file_size: number;
  checksum?: string | null;
  created_at: number;
}

export interface ComplaintStatusHistoryRecord {
  id: string;
  complaint_id: string;
  previous_status: string | null;
  new_status: string;
  remarks: string | null;
  created_at: number;
}

export interface UserPreferenceRecord {
  key: string;
  value: string;
  updated_at: number;
}

export interface SyncQueueRecord {
  id: string;
  entity_type: SyncEntityType;
  entity_id: string;
  operation: SyncOperation;
  retry_count: number;
  last_error: string | null;
  created_at: number;
  updated_at: number;
}

export interface CreateComplaintInput {
  id?: string;
  reference_id?: string;
  citizen_id?: string | null;
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  latitude: number;
  longitude: number;
  address: string;
  queueForSync?: boolean;
  initialRemarks?: string;
}

export interface SQLRunResult {
  changes: number;
  lastInsertRowid?: number;
}

export interface SQLiteAdapter {
  readonly adapterName: string;
  readonly isNative: boolean;
  open(): Promise<void>;
  close(): Promise<void>;
  execute(sql: string): Promise<void>;
  run(sql: string, params?: unknown[]): Promise<SQLRunResult>;
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  transaction<T>(fn: () => Promise<T>): Promise<T>;
  getSchemaVersion(): Promise<number>;
  setSchemaVersion(version: number): Promise<void>;
  checkIntegrity?(): Promise<boolean>;
  backup?(destinationPath: string): Promise<void>;
}

/**
 * Generates a collision-resistant local complaint reference ID.
 * Clearly distinct from official government acknowledgement numbers.
 * Format: LOC-TN-YYYYMMDD-XXXXXXXX
 */
export function generateLocalReferenceId(now: number = Date.now()): string {
  const date = new Date(now);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');

  let randomHex = '';
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(4);
    globalThis.crypto.getRandomValues(bytes);
    randomHex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  } else {
    randomHex = Math.floor(Math.random() * 0xffffffff)
      .toString(16)
      .padStart(8, '0')
      .toUpperCase();
  }

  return `LOC-TN-${y}${m}${d}-${randomHex}`;
}

export function generateUuid(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
