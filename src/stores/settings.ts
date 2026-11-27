import { create } from 'zustand';
import { getSettings, patchSettings } from '@/db/schema';
import { DEFAULT_SETTINGS, type Settings } from '@/db/types';
import { applyLang } from '@/i18n';
import { applyLook } from '@/styles/themes';

interface SettingsState {
  settings: Settings;
  ready: boolean;
  /** True for the 100ms dip of the 200ms language crossfade. */
  langFading: boolean;
  load: () => Promise<void>;
  update: (patch: Partial<Omit<Settings, 'key'>>) => Promise<void>;
}

export function applyTheme(theme: Settings['theme'], look?: string): void {
  // Black + gold is the house look: 'system' (the old default) now means dark too; only an explicit 'light' gives gold-on-cream.
  const dark = theme !== 'light';
  applyLook(look, dark);
}

export const useSettings = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  ready: false,
  langFading: false,
  load: async () => {
    const s = await getSettings();
    applyLang(s.lang);
    applyTheme(s.theme, s.look);
    set({ settings: s, ready: true });
  },
  update: async (patch) => {
    const next = await patchSettings(patch);
    if (patch.lang && patch.lang !== get().settings.lang) {
      // Cross-script swap: fade out, swap text while invisible, fade in. Never slide.
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      set({ langFading: true });
      await new Promise((r) => setTimeout(r, reduced ? 0 : 100));
      applyLang(next.lang);
      set({ settings: next, langFading: false });
      return;
    }
    if (patch.theme || patch.look) applyTheme(next.theme, next.look);
    set({ settings: next });
  },
}));
