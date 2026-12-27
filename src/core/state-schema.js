export const APP_STATE_SCHEMA_VERSION = 1;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function migrateAppState(value) {
  if (!isRecord(value)) throw new TypeError('Saved app data must be an object');

  let state = { ...value };
  let version = Object.hasOwn(state, 'schemaVersion') ? state.schemaVersion : 0;
  if (!Number.isSafeInteger(version) || version < 0) {
    throw new TypeError('Saved app data has an invalid schema version');
  }
  if (version > APP_STATE_SCHEMA_VERSION) {
    throw new RangeError('Saved app data uses a newer schema version');
  }

  while (version < APP_STATE_SCHEMA_VERSION) {
    switch (version) {
      case 0:
        version = 1;
        state = { ...state, schemaVersion: version };
        break;
      default:
        throw new RangeError(`No migration exists for app schema version ${version}`);
    }
  }

  return {
    state,
    changed: JSON.stringify(state) !== JSON.stringify(value)
  };
}
