/** Public, read-only update channel (Cloudflare R2 public bucket, prefix amarsongsar/). No secrets here. */
export const UPDATE_BASE_URL = 'https://pub-1b3ab2dd31cd4a128e2ab2008c51d329.r2.dev/amarsongsar';
export const UPDATE_MANIFEST_URL = `${UPDATE_BASE_URL}/latest.json`;
/** Resume checks are throttled to one per this interval; a cold launch always checks. */
export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
