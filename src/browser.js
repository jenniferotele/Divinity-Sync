import * as DivineCore from './core/index.js';
import * as DivineStorage from './services/state-repository.js';
import * as DivineProfile from './services/profile-repository.js';
import * as DivineConflict from './services/profile-conflict.js';
import * as DivineSyncStatus from './services/sync-status.js';

window.DivinitySyncCore = Object.freeze({
  version: 1,
  ...DivineCore
});
window.DivinitySyncStorage = Object.freeze({
  ...DivineStorage,
  ...DivineProfile,
  ...DivineConflict,
  ...DivineSyncStatus
});

window.dispatchEvent(new CustomEvent('divinitysync:core-ready', {
  detail: { version: 1 }
}));
