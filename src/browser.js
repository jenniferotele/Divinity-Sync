import * as DivineCore from './core/index.js';
import * as DivineStorage from './services/state-repository.js';
import * as DivineProfile from './services/profile-repository.js';
import * as DivineConflict from './services/profile-conflict.js';
import * as DivineDomainSync from './services/domain-sync.js';
import * as DivineSyncStatus from './services/sync-status.js';
import * as DivineVault from './services/vault-crypto.js';

window.DivinitySyncCore = Object.freeze({
  version: 1,
  ...DivineCore
});
window.DivinitySyncStorage = Object.freeze({
  ...DivineStorage,
  ...DivineProfile,
  ...DivineConflict,
  ...DivineDomainSync,
  ...DivineSyncStatus,
  ...DivineVault
});

window.dispatchEvent(new CustomEvent('divinitysync:core-ready', {
  detail: { version: 1 }
}));
