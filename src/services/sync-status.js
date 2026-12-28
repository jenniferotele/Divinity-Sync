export const OFFLINE_SYNC_MESSAGE = 'Offline. Saved on this device; sync will resume when you reconnect.';

export function getSyncFailureMessage(error, online) {
  if (error instanceof RangeError && error.message.includes('newer schema version')) {
    return 'Cloud data uses a newer format. Sync is paused to protect it.';
  }
  if (!online) return OFFLINE_SYNC_MESSAGE;
  return 'Not synced yet. Saved on this device.';
}
