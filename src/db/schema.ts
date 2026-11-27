import Dexie, { type Table } from 'dexie';
import type { BackupLog, Category, Settings, Snapshot, Transaction } from './types';
import { DEFAULT_SETTINGS } from './types';
import { DEFAULT_CATEGORIES } from './seed';

export class AmarSongsarDB extends Dexie {
  transactions!: Table<Transaction, string>;
  categories!: Table<Category, string>;
  settings!: Table<Settings, string>;
  backupLogs!: Table<BackupLog, number>;
  /** Web-only rolling snapshots (keep 10) since browsers can't write to a folder silently. */
  snapshots!: Table<Snapshot, number>;

  constructor() {
    super('amar-songsar');
    this.version(1).stores({
      transactions: 'id, type, categoryId, date, createdAt, [type+date]',
      categories: 'id, type, order',
      settings: 'key',
      backupLogs: '++id, createdAt',
      snapshots: '++id, createdAt',
    });
    this.on('populate', async (tx) => {
      await tx.table('categories').bulkAdd(DEFAULT_CATEGORIES);
      await tx.table('settings').add(DEFAULT_SETTINGS);
    });
  }
}

export const db = new AmarSongsarDB();

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get('app');
  if (s) return { ...DEFAULT_SETTINGS, ...s };
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function patchSettings(patch: Partial<Omit<Settings, 'key'>>): Promise<Settings> {
  const current = await getSettings();
  const next: Settings = { ...current, ...patch, key: 'app' };
  await db.settings.put(next);
  return next;
}
