const DOMAIN_FIELDS = Object.freeze({
  psyche: ['psyche'],
  routines: ['lists', 'done', 'tabs'],
  journals: ['logs'],
  finance: ['tx', 'bills', 'until'],
  kitchen: ['grocery', 'recipes'],
  calendar: ['calendarEvents'],
  missions: ['missions'],
  wishes: ['wishes'],
  rewards: ['rewardCatalog', 'rewardLedger', 'rewardRedemptions'],
  career: ['career'],
  health: ['health', 'cycle', 'medication'],
  relationships: ['relationships'],
  legacy: ['legacy'],
  timers: ['timers'],
  dreams: ['dreams'],
  entertainment: ['entertainment'],
  family: ['family'],
  homemaking: ['homemaking'],
  workspace: ['theme', 'collage', 'names', 'hidden', 'gone', 'extra', 'stickers', 'boards', 'looks', 'order', 'preferences']
});

const SYSTEM_FIELDS = new Set([
  'at', 'domainAt', 'schemaVersion', 'up', 'privateVault',
  'mediaVaultVersion', 'cloudMediaVaultVersion'
]);
const DOMAINS = [...Object.keys(DOMAIN_FIELDS), 'other'];
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const timestamp = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
}

function same(left, right) {
  return JSON.stringify(stable(left)) === JSON.stringify(stable(right));
}

function otherFields(state) {
  const known = new Set([...Object.values(DOMAIN_FIELDS).flat(), ...SYSTEM_FIELDS]);
  return Object.fromEntries(Object.keys(state).filter(key => !known.has(key)).map(key => [key, state[key]]));
}

function domainValue(state, domain) {
  if (domain === 'other') return otherFields(state);
  return Object.fromEntries(DOMAIN_FIELDS[domain]
    .filter(key => Object.hasOwn(state, key))
    .map(key => [key, state[key]]));
}

function domainTimestamp(state, domain) {
  return timestamp(state.domainAt?.[domain]) || timestamp(state.at);
}

function validateDomainTimestamps(state) {
  if (state.domainAt !== undefined && !isRecord(state.domainAt)) {
    throw new TypeError('Domain timestamps must be an object');
  }
  for (const value of Object.values(state.domainAt || {})) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new TypeError('Domain timestamps must be non-negative integers');
    }
  }
}

function assignDomain(target, source, domain) {
  const fields = domain === 'other'
    ? new Set([...Object.keys(otherFields(target)), ...Object.keys(otherFields(source))])
    : DOMAIN_FIELDS[domain];
  for (const key of fields) {
    if (Object.hasOwn(source, key)) target[key] = source[key];
    else delete target[key];
  }
}

export function touchDomainTimestamps(previous, current, at = Date.now()) {
  if (!isRecord(previous)) throw new TypeError('Previous profile state must be an object');
  if (!isRecord(current)) throw new TypeError('Current profile state must be an object');
  if (!Number.isSafeInteger(at) || at < 0) throw new TypeError('Domain timestamp must be a non-negative integer');
  validateDomainTimestamps(previous);
  validateDomainTimestamps(current);

  const state = { ...current, domainAt: { ...(isRecord(current.domainAt) ? current.domainAt : {}) } };
  const changedDomains = [];
  for (const domain of DOMAINS) {
    const previousAt = domainTimestamp(previous, domain);
    if (!same(domainValue(previous, domain), domainValue(current, domain))) {
      state.domainAt[domain] = Math.max(at, previousAt + 1);
      changedDomains.push(domain);
    } else if (!Number.isSafeInteger(state.domainAt[domain]) || state.domainAt[domain] < 0) {
      state.domainAt[domain] = domainTimestamp(current, domain) || previousAt;
    }
  }
  state.at = Math.max(at, timestamp(current.at), ...Object.values(state.domainAt).map(timestamp));
  return { state, changedDomains };
}

export function resolveDomainSync(local, cloud, { firstSync = false, conflictChoices = {} } = {}) {
  if (!isRecord(local)) throw new TypeError('Local profile state must be an object');
  if (cloud != null && !isRecord(cloud)) throw new TypeError('Cloud profile state must be an object');
  if (!isRecord(conflictChoices)) throw new TypeError('Domain conflict choices must be an object');
  for (const [domain, choice] of Object.entries(conflictChoices)) {
    if (!DOMAINS.includes(domain) || !['local', 'cloud'].includes(choice)) {
      throw new TypeError('Domain conflict choices must select local or cloud for a known domain');
    }
  }
  validateDomainTimestamps(local);
  if (cloud != null) validateDomainTimestamps(cloud);

  if (cloud == null) {
    return {
      action: 'local',
      state: local,
      preserveLocal: false,
      localDomains: DOMAINS,
      cloudDomains: [],
      conflicts: [],
      shouldWriteCloud: true,
      shouldUpdateLocal: false
    };
  }
  if (firstSync) {
    return {
      action: 'cloud',
      state: cloud,
      preserveLocal: true,
      localDomains: [],
      cloudDomains: DOMAINS,
      conflicts: [],
      shouldWriteCloud: false,
      shouldUpdateLocal: true
    };
  }

  const merged = { ...local };
  const domainAt = {};
  const timestampKeys = new Set([
    ...Object.keys(isRecord(cloud.domainAt) ? cloud.domainAt : {}),
    ...Object.keys(isRecord(local.domainAt) ? local.domainAt : {})
  ]);
  for (const key of timestampKeys) {
    domainAt[key] = Math.max(timestamp(local.domainAt?.[key]), timestamp(cloud.domainAt?.[key]));
  }
  const localDomains = [];
  const cloudDomains = [];
  const conflicts = [];
  const resolvedConflicts = [];

  for (const domain of DOMAINS) {
    const localValue = domainValue(local, domain);
    const cloudValue = domainValue(cloud, domain);
    const localAt = domainTimestamp(local, domain);
    const cloudAt = domainTimestamp(cloud, domain);
    const identical = same(localValue, cloudValue);
    let winner = localAt > cloudAt ? local : cloudAt > localAt ? cloud : null;

    if (!winner && !identical) {
      const choice = conflictChoices[domain];
      if (choice === 'local') winner = local;
      else if (choice === 'cloud') winner = cloud;
      else {
        conflicts.push(domain);
        continue;
      }
      if (Math.max(localAt, cloudAt) >= Number.MAX_SAFE_INTEGER) {
        throw new RangeError(`Cannot safely advance the ${domain} conflict timestamp`);
      }
      domainAt[domain] = Math.max(localAt, cloudAt) + 1;
      resolvedConflicts.push(domain);
    }

    const selected = winner || local;
    assignDomain(merged, selected, domain);
    domainAt[domain] ??= Math.max(localAt, cloudAt);
    if (!identical) (selected === local ? localDomains : cloudDomains).push(domain);
  }

  if (conflicts.length) {
    return {
      action: 'conflict',
      state: null,
      preserveLocal: false,
      localDomains,
      cloudDomains,
      conflicts,
      resolvedConflicts,
      shouldWriteCloud: false,
      shouldUpdateLocal: false
    };
  }

  merged.at = Math.max(timestamp(local.at), timestamp(cloud.at), ...Object.values(domainAt).map(timestamp));
  merged.domainAt = domainAt;
  if (Object.hasOwn(local, 'schemaVersion') || Object.hasOwn(cloud, 'schemaVersion')) {
    merged.schemaVersion = Math.max(timestamp(local.schemaVersion), timestamp(cloud.schemaVersion));
  }
  if (Object.hasOwn(local, 'up') || Object.hasOwn(cloud, 'up')) {
    merged.up = { ...(isRecord(cloud.up) ? cloud.up : {}), ...(isRecord(local.up) ? local.up : {}) };
  }
  if (Object.hasOwn(local, 'mediaVaultVersion')) merged.mediaVaultVersion = local.mediaVaultVersion;
  if (Object.hasOwn(local, 'cloudMediaVaultVersion') || Object.hasOwn(cloud, 'cloudMediaVaultVersion')) {
    merged.cloudMediaVaultVersion = Math.max(
      timestamp(local.cloudMediaVaultVersion),
      timestamp(cloud.cloudMediaVaultVersion)
    );
  }

  const metadataDiffers = !same(domainAt, isRecord(cloud.domainAt) ? cloud.domainAt : {});
  const shouldWriteCloud = localDomains.length > 0 || metadataDiffers;
  const shouldUpdateLocal = cloudDomains.length > 0 || !same(domainAt, isRecord(local.domainAt) ? local.domainAt : {});
  const action = localDomains.length && cloudDomains.length
    ? 'merged'
    : localDomains.length
      ? 'local'
      : cloudDomains.length
        ? 'cloud'
        : 'same';

  return {
    action,
    state: merged,
    preserveLocal: cloudDomains.length > 0,
    localDomains,
    cloudDomains,
    conflicts,
    resolvedConflicts,
    shouldWriteCloud,
    shouldUpdateLocal
  };
}
