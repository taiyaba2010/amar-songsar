import { IS_NATIVE } from '@/lib/platform';

/** Native-only boot: edge-to-edge safe areas. Dynamic import keeps the web bundle lean. */
export async function initNative(): Promise<void> {
  if (!IS_NATIVE) return;
  const { SafeArea } = await import('@capacitor-community/safe-area');
  const dark = document.documentElement.classList.contains('dark');
  await SafeArea.enable({
    config: {
      customColorsForSystemBars: true,
      statusBarColor: '#00000000',
      statusBarContent: dark ? 'light' : 'dark',
      navigationBarColor: '#00000000',
      navigationBarContent: dark ? 'light' : 'dark',
    },
  });
}
