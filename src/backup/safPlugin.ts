import { registerPlugin } from '@capacitor/core';

/**
 * Thin bridge to the native SafBackup plugin (android-resources/SafBackupPlugin.java).
 * Capacitor's Filesystem cannot write into a SAF tree URI, so this small plugin does it
 * with DocumentFile and a persisted URI permission.
 */
export interface SafFileEntry { name: string; uri: string; size: number; lastModified: number }

export interface SafBackupPlugin {
  pickFolder(): Promise<{ uri: string; name: string }>;
  hasAccess(options: { treeUri: string }): Promise<{ granted: boolean }>;
  writeFile(options: { treeUri: string; name: string; data: string; mimeType: string }): Promise<{ uri: string }>;
  listFiles(options: { treeUri: string; prefix: string }): Promise<{ files: SafFileEntry[] }>;
  deleteFile(options: { uri: string }): Promise<{ deleted: boolean }>;
}

export const SafBackup = registerPlugin<SafBackupPlugin>('SafBackup');
