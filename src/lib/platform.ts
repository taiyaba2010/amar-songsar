import { Capacitor } from '@capacitor/core';

export const IS_NATIVE: boolean = Capacitor.isNativePlatform();
export const PLATFORM: string = Capacitor.getPlatform();
