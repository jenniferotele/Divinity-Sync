import { migrateAppState } from '../core/state-schema.js';

export function createAppStateRepository(storage, key) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
    throw new TypeError('App state storage must support getItem and setItem');
  }
  if (typeof key !== 'string' || !key) {
    throw new TypeError('App state storage key must be a non-empty string');
  }

  return Object.freeze({
    read() {
      const raw = storage.getItem(key);
      if (raw === null) return { state: migrateAppState({}).state, changed: true };

      let value;
      try {
        value = JSON.parse(raw);
      } catch (error) {
        throw new SyntaxError('Saved app data is not valid JSON', { cause: error });
      }
      return migrateAppState(value);
    },
    write(value) {
      const { state } = migrateAppState(value);
      const serialized = JSON.stringify(state);
      if (typeof serialized !== 'string') {
        throw new TypeError('Saved app data could not be serialized');
      }
      storage.setItem(key, serialized);
      return state;
    }
  });
}
