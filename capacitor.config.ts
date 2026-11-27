import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yourname.amarsongsar',
  appName: 'আমার সংসার',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#070707',
  },
  plugins: {
    SafeArea: { enabled: true, customColorsForSystemBars: true, statusBarColor: '#00000000', statusBarContent: 'light', navigationBarColor: '#00000000', navigationBarContent: 'light', offset: 0 },
  },
};

export default config;
