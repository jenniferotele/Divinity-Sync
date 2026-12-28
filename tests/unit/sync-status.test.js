import test from 'node:test';
import assert from 'node:assert/strict';
import { getSyncFailureMessage, OFFLINE_SYNC_MESSAGE } from '../../src/services/sync-status.js';

test('reports offline sync failures without implying cloud progress', () => {
  assert.equal(getSyncFailureMessage(new Error('network error'), false), OFFLINE_SYNC_MESSAGE);
});

test('keeps the newer-schema safety message when the browser is offline', () => {
  assert.equal(
    getSyncFailureMessage(new RangeError('Saved app data uses a newer schema version'), false),
    'Cloud data uses a newer format. Sync is paused to protect it.'
  );
});

test('reports a recoverable sync failure while online', () => {
  assert.equal(
    getSyncFailureMessage(new Error('permission denied'), true),
    'Not synced yet. Saved on this device.'
  );
});
