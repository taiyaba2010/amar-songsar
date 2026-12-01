export type TxType = 'income' | 'expense';

/** One "add / subtract" change made to a transaction's amount after it was entered. */
export interface Adjustment {
  at: number; // epoch ms
  delta: number; // positive = added, negative = subtracted
  note?: string;
  before: number;
  after: number;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number; // stored in major units (e.g. taka), always positive
  categoryId: string;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: number;
  updatedAt: number;
  /** Optional, not indexed (no Dexie migration needed). Oldest first. */
  adjustments?: Adjustment[];
}

export interface Category {
  id: string;
  type: TxType;
  /** i18n key for built-in categories (categories.food); custom ones use `name`. */
  nameKey?: string;
  name?: string;
  icon: string; // lucide icon name
  color: string; // hex
  builtIn: boolean;
  order: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type AutoBackupMode = 'off' | 'changes' | 'daily';

export interface Settings {
  key: 'app';
  lang: 'bn' | 'en';
  theme: ThemeMode;
  /** Visual look (colour/glass variable set), see src/styles/themes.ts. */
  look?: string;
  currency: string;
  autoBackupMode: AutoBackupMode;
  autoBackupEvery: number;
  changesSinceBackup: number;
  lastBackupAt: number | null;
}

export interface BackupLog {
  id?: number;
  createdAt: number;
  fileName: string;
  location: 'saf' | 'app' | 'download';
  /** Full path / SAF document uri when available, used for pruning. */
  path: string;
  txCount: number;
  sizeBytes: number;
  checksum: string;
  status: 'ok' | 'failed';
}

export const DEFAULT_SETTINGS: Settings = {
  key: 'app',
  lang: 'bn',
  theme: 'dark',
  look: 'gold-glass',
  currency: '৳',
  autoBackupMode: 'daily',
  autoBackupEvery: 10,
  changesSinceBackup: 0,
  lastBackupAt: null,
};

export interface Snapshot {
  id?: number;
  createdAt: number;
  fileName: string;
  json: string;
}
