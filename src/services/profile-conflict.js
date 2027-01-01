const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const timestamp = state => Number.isFinite(state.at) && state.at >= 0 ? state.at : 0;

function comparableState(value, root = true) {
  if (Array.isArray(value)) return value.map(item => comparableState(item, false));
  if (!isRecord(value)) return value;

  return Object.fromEntries(Object.keys(value)
    .filter(key => !(root && ['up', 'privateVault'].includes(key)))
    .sort()
    .map(key => [key, comparableState(value[key], false)]));
}

function sameProfileState(left, right) {
  return JSON.stringify(comparableState(left)) === JSON.stringify(comparableState(right));
}

export function resolveProfileConflict(local, cloud, { firstSync = false } = {}) {
  if (!isRecord(local)) throw new TypeError('Local profile state must be an object');
  if (cloud == null) return { action: 'local', preserveLocal: false };
  if (!isRecord(cloud)) throw new TypeError('Cloud profile state must be an object');

  if (firstSync) return { action: 'cloud', preserveLocal: true };

  const localAt = timestamp(local);
  const cloudAt = timestamp(cloud);
  if (localAt > cloudAt) return { action: 'local', preserveLocal: false };
  if (cloudAt > localAt) return { action: 'cloud', preserveLocal: false };
  if (sameProfileState(local, cloud)) return { action: 'same', preserveLocal: false };
  return { action: 'conflict', preserveLocal: false };
}
