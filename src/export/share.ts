import { Directory, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import { FileOpener } from '@capacitor-community/file-opener';
import { downloadBlob } from '@/backup/storage';
import { SafBackup } from '@/backup/safPlugin';
import { IS_NATIVE } from '@/lib/platform';

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

const FOLDER_KEY = 'amar-songsar.backup.folderUri';

export interface SavedExport { uri: string; opened: boolean }

/**
 * One tap → report file is generated AND opened.
 * Native: the file is written to app cache (always allowed, no storage permission) and opened
 * straight away in the phone's PDF / Excel viewer. A copy is also kept in the user's chosen
 * backup folder (SAF) when one is set. If no viewer is installed, the share sheet opens instead.
 * Web: the file downloads.
 */
export async function saveExport(fileName: string, blob: Blob): Promise<SavedExport> {
  if (!IS_NATIVE) {
    downloadBlob(fileName, blob);
    return { uri: fileName, opened: true };
  }
  const data = await blobToBase64(blob);
  const res = await Filesystem.writeFile({ path: `exports/${fileName}`, data, directory: Directory.Cache, recursive: true });

  // Keep a permanent copy in the user's chosen folder (best effort, never blocks opening).
  try {
    const { value: treeUri } = await Preferences.get({ key: FOLDER_KEY });
    if (treeUri) await SafBackup.writeFile({ treeUri, name: fileName, data, mimeType: blob.type });
  } catch {
    /* folder access revoked — the opened copy is still there */
  }

  try {
    await FileOpener.open({ filePath: res.uri, contentType: blob.type, openWithDefault: true });
    return { uri: res.uri, opened: true };
  } catch {
    await Share.share({ title: fileName, files: [res.uri], dialogTitle: fileName });
    return { uri: res.uri, opened: false };
  }
}

/**
 * WhatsApp share. Native: system share sheet (WhatsApp appears as a target) with the file attached.
 * Web: Web Share API with files when supported, else wa.me with a text summary.
 */
export async function shareToWhatsApp(opts: { fileName: string; blob: Blob; text: string }): Promise<void> {
  if (IS_NATIVE) {
    const res = await Filesystem.writeFile({ path: opts.fileName, data: await blobToBase64(opts.blob), directory: Directory.Cache });
    await Share.share({ title: opts.fileName, text: opts.text, files: [res.uri], dialogTitle: 'WhatsApp' });
    return;
  }
  const file = new File([opts.blob], opts.fileName, { type: opts.blob.type });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], text: opts.text, title: opts.fileName });
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(opts.text)}`, '_blank', 'noopener');
}
