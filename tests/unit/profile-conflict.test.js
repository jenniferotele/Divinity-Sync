import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveProfileConflict } from '../../src/services/profile-conflict.js';

test('uses the cloud version on a profile first sync and preserves the local copy', () => {
  const result = resolveProfileConflict({ at: 900 }, { at: 100 }, { firstSync: true });

  assert.deepEqual(result, { action: 'cloud', preserveLocal: true });
});

test('uses the state with the newer valid timestamp after first sync', () => {
  assert.equal(resolveProfileConflict({ at: 200 }, { at: 100 }).action, 'local');
  assert.equal(resolveProfileConflict({ at: 100 }, { at: 200 }).action, 'cloud');
  assert.equal(resolveProfileConflict({ at: 'invalid' }, { at: 100 }).action, 'cloud');
});

test('treats identical timestamped state as synced despite local upload metadata', () => {
  const local = { at: 100, profile: { name: 'Jen' }, up: { mediaA: true } };
  const cloud = { profile: { name: 'Jen' }, at: 100, up: {} };

  assert.deepEqual(resolveProfileConflict(local, cloud), { action: 'same', preserveLocal: false });
});

test('ignores randomized vault envelopes when comparing decrypted profile state', () => {
  const local = { at: 100, profile: { name: 'Jen' }, privateVault: { iv: 'local' } };
  const cloud = { at: 100, profile: { name: 'Jen' }, privateVault: { iv: 'cloud' } };

  assert.deepEqual(resolveProfileConflict(local, cloud), { action: 'same', preserveLocal: false });
});

test('pauses on divergent edits with identical timestamps instead of overwriting either', () => {
  assert.deepEqual(
    resolveProfileConflict({ at: 100, journal: 'local' }, { at: 100, journal: 'cloud' }),
    { action: 'conflict', preserveLocal: false }
  );
});

test('rejects malformed local or cloud profile states', () => {
  assert.throws(() => resolveProfileConflict(null, null), /Local profile state/);
  assert.throws(() => resolveProfileConflict({}, 'invalid'), /Cloud profile state/);
});
