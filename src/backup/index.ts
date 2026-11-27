import { db, getSettings, patchSettings } from '@/db/schema';
import { backupFileName } from './format';
import { buildBackup } from './serialize';
import { pruneBackups, writeBackupFile } from './storage';

export * from './format';
export * from './storage';
export * from './restore';

let running: Promise<void> | null = null;

/** Single-flight backup: concurrent callers share one run so we never write duplicates. */
export function runBackup(opts: { download: boolean } = { download: true }): Promise<void> {
  if (running) return running;
  running = (async () => {
    const file = await buildBackup();
    const json = JSON.stringify(file, null, 2);
    const fileName = backupFileName();
    try {
      const { location, path } = await writeBackupFile(fileName, json, opts);
      await db.backupLogs.add({ createdAt: Date.now(), fileName, location, path, txCount: file.counts.transactions, sizeBytes: json.length, checksum: file.checksum, status: 'ok' });
      await patchSettings({ changesSinceBackup: 0, lastBackupAt: Date.now() });
      await pruneBackups();
    } catch (err) {
      await db.backupLogs.add({ createdAt: Date.now(), fileName, location: 'app', path: '', txCount: file.counts.transactions, sizeBytes: 0, checksum: file.checksum, status: 'failed' });
      throw err;
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Called after every data change and on app start. Silent: never downloads on web. */
export async function maybeAutoBackup(changed: boolean): Promise<boolean> {
  const s = changed ? await patchSettings({ changesSinceBackup: (await getSettings()).changesSinceBackup + 1 }) : await getSettings();
  const due =
    (s.autoBackupMode === 'changes' && s.changesSinceBackup >= s.autoBackupEvery) ||
    (s.autoBackupMode === 'daily' && (s.lastBackupAt === null || Date.now() - s.lastBackupAt >= DAY_MS) && (s.changesSinceBackup > 0 || s.lastBackupAt === null));
  if (!due) return false;
  await runBackup({ download: false }).catch(() => undefined);
  return true;
}
