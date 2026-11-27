import { FilePicker } from '@capawesome/capacitor-file-picker';
import { db } from '@/db/schema';
import { IS_NATIVE } from '@/lib/platform';
import { validateBackup, type ValidationResult } from './format';
import { applyBackup } from './serialize';

const decodeBase64Utf8 = (b64: string): string => {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

/** Opens the system picker and returns the validated backup (not yet applied). */
export async function pickBackupFile(): Promise<ValidationResult | null> {
  if (IS_NATIVE) {
    const res = await FilePicker.pickFiles({ types: ['application/json', 'text/json', 'text/plain', 'application/octet-stream', '*/*'], limit: 1, readData: true });
    const file = res.files[0];
    if (!file?.data) return null;
    return validateBackup(decodeBase64Utf8(file.data));
  }
  return new Promise<ValidationResult | null>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      resolve(await validateBackup(await f.text()));
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function loadSnapshot(id: number): Promise<ValidationResult | null> {
  const snap = await db.snapshots.get(id);
  return snap ? validateBackup(snap.json) : null;
}

export { applyBackup };
