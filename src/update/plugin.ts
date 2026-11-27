import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';

/** Bridge to android-resources/AppUpdaterPlugin.java. */
export interface AppUpdaterPlugin {
  getInfo(): Promise<{ versionCode: number; versionName: string; packageName: string }>;
  fetchText(options: { url: string }): Promise<{ text: string }>;
  download(options: { url: string; sha256: string; fileName: string }): Promise<{ path: string; size: number }>;
  canInstall(): Promise<{ allowed: boolean }>;
  openInstallSettings(): Promise<{ allowed: boolean }>;
  install(options: { path: string }): Promise<void>;
  addListener(event: 'progress', fn: (p: { done: number; total: number }) => void): Promise<PluginListenerHandle>;
}

export const AppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater');
