import { Preferences } from '@capacitor/preferences';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { db } from '@/db/schema';
import type { BackupLog } from '@/db/types';
import { IS_NATIVE } from '@/lib/platform';
import { BACKUP_FILE_PREFIX, BACKUP_KEEP } from './format';
import { SafBackup } from './safPlugin';

const PREF_FOLDER_URI = 'amar-songsar.backup.folderUri';
const PREF_FOLDER_NAME = 'amar-songsar.backup.folderName';
const APP_DIR = 'AmarSongsar';

export interface BackupFolder { uri: string; name: string }

export async function getBackupFolder(): Promise<BackupFolder | null> {
  const [{ value: uri }, { value: name }] = await Promise.all([Preferences.get({ key: PREF_FOLDER_URI }), Preferences.get({ key: PREF_FOLDER_NAME })]);
  if (!uri) return null;
  if (IS_NATIVE) {
    const { granted } = await SafBackup.hasAccess({ treeUri: uri }).catch(() => ({ granted: false }));
    if (!granted) return null; // user revoked access in system settings
  }
  return { uri, name: name ?? uri };
}

export async function chooseBackupFolder(): Promise<BackupFolder | null> {
  if (!IS_NATIVE) return null;
  const res = await SafBackup.pickFolder();
  await Preferences.set({ key: PREF_FOLDER_URI, value: res.uri });
  await Preferences.set({ key: PREF_FOLDER_NAME, value: res.name });
  return res;
}

export interface WriteResult { location: BackupLog['location']; path: string }

/** Writes the backup to: SAF folder (native, chosen) → app Documents (native) → download + snapshot (web). */
export async function writeBackupFile(fileName: string, json: string, opts: { download: boolean }): Promise<WriteResult> {
  if (IS_NATIVE) {
    const folder = await getBackupFolder();
    if (folder) {
      const { uri } = await SafBackup.writeFile({ treeUri: folder.uri, name: fileName, data: json, mimeType: 'application/json' });
      return { location: 'saf', path: uri };
    }
    const path = `${APP_DIR}/${fileName}`;
    await Filesystem.writeFile({ path, data: json, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
    return { location: 'app', path };
  }
  await db.snapshots.add({ createdAt: Date.now(), fileName, json });
  if (opts.download) downloadText(fileName, json, 'application/json');
  return { location: opts.download ? 'download' : 'app', path: fileName };
}

export function downloadText(fileName: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  downloadBlob(fileName, blob);
}

export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Keep only the newest BACKUP_KEEP backups wherever they live. */
export async function pruneBackups(): Promise<void> {
  if (IS_NATIVE) {
    const folder = await getBackupFolder();
    if (folder) {
      const { files } = await SafBackup.listFiles({ treeUri: folder.uri, prefix: BACKUP_FILE_PREFIX });
      const sorted = [...files].sort((a, b) => b.name.localeCompare(a.name));
      await Promise.all(sorted.slice(BACKUP_KEEP).map((f) => SafBackup.deleteFile({ uri: f.uri })));
    } else {
      const { files } = await Filesystem.readdir({ path: APP_DIR, directory: Directory.Documents }).catch(() => ({ files: [] }));
      const names = files.map((f) => f.name).filter((n) => n.startsWith(BACKUP_FILE_PREFIX)).sort().reverse();
      await Promise.all(names.slice(BACKUP_KEEP).map((n) => Filesystem.deleteFile({ path: `${APP_DIR}/${n}`, directory: Directory.Documents })));
    }
  } else {
    const ids = await db.snapshots.orderBy('createdAt').reverse().offset(BACKUP_KEEP).primaryKeys();
    await db.snapshots.bulkDelete(ids);
  }
  const oldLogs = await db.backupLogs.orderBy('createdAt').reverse().offset(BACKUP_KEEP * 3).primaryKeys();
  await db.backupLogs.bulkDelete(oldLogs);
}
