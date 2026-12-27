import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_STATE_SCHEMA_VERSION } from '../../src/core/state-schema.js';
import { createAppStateRepository } from '../../src/services/state-repository.js';

function memoryStorage(initialValue = null) {
  let value = initialValue;
  return {
    getItem: () => value,
    setItem: (_key, next) => { value = next; },
    raw: () => value
  };
}

test('initializes an empty profile with the current schema version', () => {
  const storage = memoryStorage();
  const result = createAppStateRepository(storage, 'profile').read();

  assert.deepEqual(result, {
    state: { schemaVersion: APP_STATE_SCHEMA_VERSION },
    changed: true
  });
  assert.equal(storage.raw(), null);
});

test('reads legacy data through the schema migrator without writing during read', () => {
  const legacy = { tabs: [{ name: 'Today', days: {} }], privateData: 'preserved' };
  const storage = memoryStorage(JSON.stringify(legacy));
  const repository = createAppStateRepository(storage, 'profile');
  const result = repository.read();

  assert.equal(result.changed, true);
  assert.equal(result.state.schemaVersion, APP_STATE_SCHEMA_VERSION);
  assert.equal(result.state.privateData, legacy.privateData);
  assert.equal(storage.raw(), JSON.stringify(legacy));
});

test('writes validated migrated data and rejects downgrades without changing storage', () => {
  const storage = memoryStorage('untouched');
  const repository = createAppStateRepository(storage, 'profile');
  const saved = repository.write({ tabs: [], custom: true });

  assert.equal(saved.schemaVersion, APP_STATE_SCHEMA_VERSION);
  assert.deepEqual(JSON.parse(storage.raw()), saved);

  const before = storage.raw();
  assert.throws(() => repository.write({ schemaVersion: APP_STATE_SCHEMA_VERSION + 1 }), /newer schema version/);
  assert.throws(() => repository.write({
    schemaVersion: APP_STATE_SCHEMA_VERSION,
    toJSON: () => undefined
  }), /could not be serialized/);
  assert.equal(storage.raw(), before);
});

test('reports invalid JSON and storage failures instead of returning success-shaped data', () => {
  const invalidStorage = memoryStorage('{');
  const repository = createAppStateRepository(invalidStorage, 'profile');
  assert.throws(() => repository.read(), /not valid JSON/);
  assert.equal(invalidStorage.raw(), '{');

  const failingStorage = {
    getItem: () => null,
    setItem: () => { throw new Error('quota exceeded'); }
  };
  assert.throws(() => createAppStateRepository(failingStorage, 'profile').write({}), /quota exceeded/);
});

test('requires a usable storage adapter and a non-empty key', () => {
  assert.throws(() => createAppStateRepository({}, 'profile'), /getItem and setItem/);
  assert.throws(() => createAppStateRepository(memoryStorage(), ''), /non-empty string/);
});
