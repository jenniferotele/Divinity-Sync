import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_STATE_SCHEMA_VERSION, migrateAppState } from '../../src/core/state-schema.js';

test('migrates a legacy state by adding the current schema version', () => {
  const legacy = { tabs: [{ name: 'Today', days: {} }], at: 123 };
  const result = migrateAppState(legacy);

  assert.equal(APP_STATE_SCHEMA_VERSION, 1);
  assert.equal(result.changed, true);
  assert.deepEqual(result.state, { ...legacy, schemaVersion: APP_STATE_SCHEMA_VERSION });
  assert.equal(Object.hasOwn(legacy, 'schemaVersion'), false);
});

test('keeps current state unchanged and preserves unknown feature fields', () => {
  const current = { schemaVersion: APP_STATE_SCHEMA_VERSION, futureFeature: { enabled: true } };

  assert.deepEqual(migrateAppState(current), { state: current, changed: false });
});

test('rejects malformed or newer state rather than downgrading it', () => {
  assert.throws(() => migrateAppState(null), /must be an object/);
  assert.throws(() => migrateAppState({ schemaVersion: -1 }), /invalid schema version/);
  assert.throws(() => migrateAppState({ schemaVersion: APP_STATE_SCHEMA_VERSION + 1 }), /newer schema version/);
});
