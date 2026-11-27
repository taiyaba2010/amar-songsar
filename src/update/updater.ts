import { Preferences } from '@capacitor/preferences';
import { create } from 'zustand';
import { IS_NATIVE } from '@/lib/platform';
import { UPDATE_CHECK_INTERVAL_MS, UPDATE_MANIFEST_URL } from './config';
import { AppUpdater } from './plugin';

/** Shape of amarsongsar/latest.json (written by scripts/release.sh). */
export interface UpdateManifest {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sha256: string;
  size?: number;
  notes?: string;
  notesEn?: string;
  minVersionCode?: number;
  publishedAt?: string;
}

export type UpdatePhase = 'idle' | 'available' | 'downloading' | 'permission' | 'installing' | 'error';

interface UpdateState {
  installed: { versionCode: number; versionName: string } | null;
  manifest: UpdateManifest | null;
  phase: UpdatePhase;
  progress: number; // 0..1
  error: string | null;
  checking: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const useUpdate = create<UpdateState>((set) => ({
  installed: null,
  manifest: null,
  phase: 'idle',
  progress: 0,
  error: null,
  checking: false,
  open: false,
  setOpen: (open) => set({ open }),
}));

const PREF_LAST_CHECK = 'amar-songsar.update.lastCheck';
const PREF_SNOOZED = 'amar-songsar.update.snoozedCode';

function isManifest(x: unknown): x is UpdateManifest {
  const m = x as UpdateManifest;
  return !!m && typeof m.versionCode === 'number' && typeof m.versionName === 'string' && typeof m.apkUrl === 'string' && /^https:\/\//.test(m.apkUrl) && typeof m.sha256 === 'string' && /^[0-9a-f]{64}$/i.test(m.sha256);
}

export async function installedVersion(): Promise<{ versionCode: number; versionName: string } | null> {
  if (!IS_NATIVE) return null;
  const cached = useUpdate.getState().installed;
  if (cached) return cached;
  const info = await AppUpdater.getInfo();
  const v = { versionCode: Number(info.versionCode), versionName: info.versionName };
  useUpdate.setState({ installed: v });
  return v;
}

/**
 * Checks the manifest. `reason`:
 *  - 'launch': always checks; shows the dialog unless the user chose "later" for this exact version within 6 h.
 *  - 'resume': only if the last check was ≥ 6 h ago.
 *  - 'manual': always checks and always shows the result.
 * Returns true when a newer version is available.
 */
export async function checkForUpdate(reason: 'launch' | 'resume' | 'manual'): Promise<boolean> {
  if (!IS_NATIVE) return false;
  const st = useUpdate.getState();
  if (st.checking || st.phase === 'downloading' || st.phase === 'installing') return st.phase !== 'idle';
  const now = Date.now();
  const { value: last } = await Preferences.get({ key: PREF_LAST_CHECK });
  if (reason === 'resume' && last && now - Number(last) < UPDATE_CHECK_INTERVAL_MS) return false;
  useUpdate.setState({ checking: true });
  try {
    const installed = await installedVersion();
    const { text } = await AppUpdater.fetchText({ url: `${UPDATE_MANIFEST_URL}?t=${now}` });
    await Preferences.set({ key: PREF_LAST_CHECK, value: String(now) });
    const parsed: unknown = JSON.parse(text);
    if (!isManifest(parsed) || !installed) return false;
    if (parsed.versionCode <= installed.versionCode) {
      useUpdate.setState({ manifest: parsed, phase: 'idle' });
      return false;
    }
    useUpdate.setState({ manifest: parsed, phase: 'available', error: null, progress: 0 });
    if (reason !== 'manual') {
      const { value: snoozed } = await Preferences.get({ key: PREF_SNOOZED });
      const [code, at] = (snoozed ?? '').split('@').map(Number);
      if (code === parsed.versionCode && now - at < UPDATE_CHECK_INTERVAL_MS) return true;
    }
    useUpdate.setState({ open: true });
    return true;
  } catch (e) {
    if (reason === 'manual') useUpdate.setState({ error: 'network' });
    return false;
  } finally {
    useUpdate.setState({ checking: false });
  }
}

export async function snoozeUpdate(): Promise<void> {
  const m = useUpdate.getState().manifest;
  useUpdate.setState({ open: false });
  if (m) await Preferences.set({ key: PREF_SNOOZED, value: `${m.versionCode}@${Date.now()}` });
}

let downloadedPath: string | null = null;

/** Download → verify sha256 (native) → ask for install permission if needed → system installer. */
export async function startUpdate(): Promise<void> {
  const m = useUpdate.getState().manifest;
  if (!m) return;
  useUpdate.setState({ phase: 'downloading', progress: 0, error: null });
  const handle = await AppUpdater.addListener('progress', ({ done, total }) => {
    const size = total > 0 ? total : m.size ?? 0;
    useUpdate.setState({ progress: size > 0 ? Math.min(1, done / size) : 0 });
  });
  try {
    const res = await AppUpdater.download({ url: m.apkUrl, sha256: m.sha256, fileName: `AmarSongsar-${m.versionName}.apk` });
    downloadedPath = res.path;
    useUpdate.setState({ progress: 1 });
  } catch (e) {
    const msg = String((e as { message?: string })?.message ?? e);
    useUpdate.setState({ phase: 'error', error: msg.includes('sha_mismatch') ? 'checksum' : 'network' });
    return;
  } finally {
    void handle.remove();
  }
  const { allowed } = await AppUpdater.canInstall();
  if (!allowed) {
    // Explain first (Bengali, in our dialog), then open the system switch only when the user taps.
    useUpdate.setState({ phase: 'permission' });
    return;
  }
  await installDownloaded();
}

export async function grantInstallPermission(): Promise<void> {
  const { allowed } = await AppUpdater.openInstallSettings();
  if (allowed) await installDownloaded();
  else useUpdate.setState({ phase: 'permission' });
}

async function installDownloaded(): Promise<void> {
  if (!downloadedPath) return startUpdate();
  useUpdate.setState({ phase: 'installing' });
  try {
    await AppUpdater.install({ path: downloadedPath });
    // The system installer is now on top. If the user cancels it, they can tap Install again.
    window.setTimeout(() => useUpdate.setState((s) => (s.phase === 'installing' ? { phase: 'available' } : s)), 4000);
  } catch {
    useUpdate.setState({ phase: 'error', error: 'install' });
  }
}

/** Wire launch + resume checks once. */
let wired = false;
export function initUpdater(): void {
  if (!IS_NATIVE || wired) return;
  wired = true;
  window.setTimeout(() => void checkForUpdate('launch'), 2500);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForUpdate('resume');
  });
}
