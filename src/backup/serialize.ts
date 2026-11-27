import { db, getSettings } from '@/db/schema';
import { BACKUP_APP_ID, BACKUP_FORMAT_VERSION, canonicalJSON, sha256Hex, type BackupFile, type BackupPayload } from './format';

export const APP_VERSION = '1.0.0';

export async function buildBackup(): Promise<BackupFile> {
  const [transactions, categories, settings] = await Promise.all([db.transactions.toArray(), db.categories.toArray(), getSettings()]);
  const payload: BackupPayload = {
    transactions,
    categories,
    settings: { lang: settings.lang, theme: settings.theme, currency: settings.currency, autoBackupMode: settings.autoBackupMode, autoBackupEvery: settings.autoBackupEvery },
  };
  return {
    app: BACKUP_APP_ID,
    formatVersion: BACKUP_FORMAT_VERSION,
    createdAt: new Date().toISOString(),
    appVersion: APP_VERSION,
    counts: { transactions: transactions.length, categories: categories.length },
    checksum: await sha256Hex(canonicalJSON(payload)),
    payload,
  };
}

/** Atomic replace: either everything restores or nothing changes. */
export async function applyBackup(file: BackupFile): Promise<void> {
  await db.transaction('rw', db.transactions, db.categories, db.settings, async () => {
    await db.transactions.clear();
    await db.categories.clear();
    await db.categories.bulkPut(file.payload.categories);
    await db.transactions.bulkPut(file.payload.transactions);
    const current = await db.settings.get('app');
    await db.settings.put({
      key: 'app',
      changesSinceBackup: 0,
      lastBackupAt: current?.lastBackupAt ?? null,
      ...file.payload.settings,
    });
  });
}
