import { useEffect } from 'react';
import { HashRouter } from 'react-router-dom';
import { maybeAutoBackup } from '@/backup';
import { AppShell } from '@/components/layout/AppShell';
import { applyTheme, useSettings } from '@/stores/settings';
import { initUpdater } from '@/update/updater';

export default function App() {
  const load = useSettings((s) => s.load);
  const ready = useSettings((s) => s.ready);
  const theme = useSettings((s) => s.settings.theme);

  useEffect(() => {
    void load().then(() => {
      void maybeAutoBackup(false);
      initUpdater();
    });
  }, [load]);

  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (): void => applyTheme('system', useSettings.getState().settings.look);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  if (!ready) return null;
  // HashRouter: works from file:// and Capacitor's WebView with no server rewrites.
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
