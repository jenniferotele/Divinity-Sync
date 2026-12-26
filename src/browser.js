import * as DivineCore from './core/index.js';

window.DivinitySyncCore = Object.freeze({
  version: 1,
  ...DivineCore
});

window.dispatchEvent(new CustomEvent('divinitysync:core-ready', {
  detail: { version: 1 }
}));
