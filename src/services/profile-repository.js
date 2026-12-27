import { migrateAppState } from '../core/state-schema.js';

export function createProfileRepository(client, userId) {
  if (!client || typeof client.from !== 'function') {
    throw new TypeError('Profile repository requires a Supabase client');
  }
  if (typeof userId !== 'string' || !userId) {
    throw new TypeError('Profile repository requires a signed-in user');
  }

  return Object.freeze({
    async read() {
      const { data, error } = await client.from('hq').select('data').maybeSingle();
      if (error) throw error;
      if (!data) return { state: null, changed: false };
      return migrateAppState(data.data);
    },
    async write(value) {
      const { state } = migrateAppState(value);
      const { error } = await client.from('hq').upsert({ user_id: userId, data: state });
      if (error) throw error;
      return state;
    }
  });
}
