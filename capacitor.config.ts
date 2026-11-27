import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yourname.amarsongsar',
  appName: 'আমার সংসার',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#FDFCF7',
  },
  plugins: {
    SafeArea: { enabled: true, customColorsForSystemBars: true, statusBarColor: '#00000000', statusBarContent: 'dark', navigationBarColor: '#00000000', navigationBarContent: 'dark', offset: 0 },
  },
};

export default config;
