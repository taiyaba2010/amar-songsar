import type { Category, Settings, Transaction } from '@/db/types';

export const BACKUP_APP_ID = 'com.yourname.amarsongsar';
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_FILE_PREFIX = 'amar-songsar-backup-';
export const BACKUP_KEEP = 10;

export interface BackupPayload {
  transactions: Transaction[];
  categories: Category[];
  settings: Omit<Settings, 'key' | 'changesSinceBackup' | 'lastBackupAt'>;
}

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  formatVersion: number;
  createdAt: string; // ISO
  appVersion: string;
  counts: { transactions: number; categories: number };
  /** SHA-256 hex over canonicalJSON(payload). */
  checksum: string;
  payload: BackupPayload;
}

/** Stable key order so the checksum is reproducible across devices/engines. */
export function canonicalJSON(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJSON).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJSON(obj[k])}`).join(',')}}`;
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function backupFileName(date: Date = new Date()): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `${BACKUP_FILE_PREFIX}${stamp}.json`;
}

export type ValidationError = 'invalid' | 'checksum' | 'version';

export type ValidationResult = { ok: true; file: BackupFile } | { ok: false; error: ValidationError };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function isTx(v: unknown): v is Transaction {
  return isObj(v) && typeof v.id === 'string' && (v.type === 'income' || v.type === 'expense') && typeof v.amount === 'number' && typeof v.categoryId === 'string' && typeof v.date === 'string';
}
function isCat(v: unknown): v is Category {
  return isObj(v) && typeof v.id === 'string' && (v.type === 'income' || v.type === 'expense') && typeof v.icon === 'string';
}

/** Migrations keyed by the version they upgrade FROM. Add entries when the format changes. */
const MIGRATIONS: Record<number, (f: BackupFile) => BackupFile> = {};

export async function validateBackup(raw: string): Promise<ValidationResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'invalid' };
  }
  if (!isObj(parsed) || parsed.app !== BACKUP_APP_ID || !isObj(parsed.payload) || typeof parsed.checksum !== 'string' || typeof parsed.formatVersion !== 'number') {
    return { ok: false, error: 'invalid' };
  }
  if (parsed.formatVersion > BACKUP_FORMAT_VERSION) return { ok: false, error: 'version' };
  const p = parsed.payload;
  if (!Array.isArray(p.transactions) || !Array.isArray(p.categories) || !p.transactions.every(isTx) || !p.categories.every(isCat) || !isObj(p.settings)) {
    return { ok: false, error: 'invalid' };
  }
  let file = parsed as unknown as BackupFile;
  const expected = await sha256Hex(canonicalJSON(file.payload));
  if (expected !== file.checksum) return { ok: false, error: 'checksum' };
  for (let v = file.formatVersion; v < BACKUP_FORMAT_VERSION; v++) {
    const m = MIGRATIONS[v];
    if (m) file = m(file);
  }
  return { ok: true, file };
}
