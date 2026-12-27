import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_STATE_SCHEMA_VERSION } from '../../src/core/state-schema.js';
import { createProfileRepository } from '../../src/services/profile-repository.js';

function fakeSupabase({ data = null, readError = null, writeError = null } = {}) {
  const calls = { upserts: [] };
  const client = {
    from(table) {
      calls.table = table;
      return {
        select(column) {
          calls.selected = column;
          return { maybeSingle: async () => ({ data, error: readError }) };
        },
        upsert: async value => {
          calls.upserts.push(value);
          return { error: writeError };
        }
      };
    }
  };
  return { client, calls };
}

test('reads and migrates a signed-in profile through the hq repository', async () => {
  const { client, calls } = fakeSupabase({
    data: { data: { at: 123, extension: { keep: true } } }
  });
  const result = await createProfileRepository(client, 'user-1').read();

  assert.equal(calls.table, 'hq');
  assert.equal(calls.selected, 'data');
  assert.equal(result.state.schemaVersion, APP_STATE_SCHEMA_VERSION);
  assert.equal(result.state.extension.keep, true);
  assert.equal(result.changed, true);
});

test('reports an absent profile without fabricating a cloud write', async () => {
  const { client, calls } = fakeSupabase();
  const result = await createProfileRepository(client, 'user-1').read();

  assert.deepEqual(result, { state: null, changed: false });
  assert.deepEqual(calls.upserts, []);
});

test('writes validated state scoped to the signed-in user', async () => {
  const { client, calls } = fakeSupabase();
  const repository = createProfileRepository(client, 'user-1');
  const result = await repository.write({ at: 456 });

  assert.equal(result.schemaVersion, APP_STATE_SCHEMA_VERSION);
  assert.deepEqual(calls.upserts, [{ user_id: 'user-1', data: result }]);
});

test('does not upsert unsupported state and surfaces Supabase failures', async () => {
  const unsupported = fakeSupabase();
  const repository = createProfileRepository(unsupported.client, 'user-1');
  await assert.rejects(() => repository.write({ schemaVersion: APP_STATE_SCHEMA_VERSION + 1 }), /newer schema version/);
  assert.deepEqual(unsupported.calls.upserts, []);

  const failedRead = createProfileRepository(fakeSupabase({ readError: new Error('network down') }).client, 'user-1');
  await assert.rejects(() => failedRead.read(), /network down/);

  const failedWrite = createProfileRepository(fakeSupabase({ writeError: new Error('permission denied') }).client, 'user-1');
  await assert.rejects(() => failedWrite.write({}), /permission denied/);
});

test('requires a valid Supabase client and signed-in user ID', () => {
  assert.throws(() => createProfileRepository({}, 'user-1'), /Supabase client/);
  assert.throws(() => createProfileRepository({ from() {} }, ''), /signed-in user/);
});
