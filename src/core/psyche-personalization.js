import { PSYCHE_QUESTIONS } from '../data/psyche-questions.js';

const PALETTES = Object.freeze({
  'Pastel and soft': {
    bg: '#f8ece8', card: '#fffaf6', ink: '#553647', o: '#c4567f',
    soft: '#efd9dd', butter: '#fbe7a8', mint: '#d3ead9', lilac: '#e4dcf2'
  },
  'Jewel-toned': {
    bg: '#eee1e9', card: '#fff8fc', ink: '#43283d', o: '#a43d70',
    soft: '#dec5d6', butter: '#e9c48a', mint: '#c8dcca', lilac: '#d8c6e8'
  },
  Neutrals: {
    bg: '#f1ebe2', card: '#fffdf7', ink: '#50443b', o: '#a76073',
    soft: '#dfd2c8', butter: '#eddbad', mint: '#d9e2d4', lilac: '#e4d8e8'
  },
  'Black and bold': {
    bg: '#ede2e7', card: '#fff9fc', ink: '#392936', o: '#a52c62',
    soft: '#d8c2ce', butter: '#edc3d6', mint: '#d8e2dd', lilac: '#dfd0e7'
  }
});

const AESTHETIC_STYLES = Object.freeze({
  Coquette: { tape: '', pattern: '', round: 22 },
  'Dark femme': { tape: 'off', pattern: 'plain', round: 14 },
  'Minimal luxe': { tape: 'off', pattern: 'plain', round: 18 },
  Cottagecore: { tape: '', pattern: '', round: 20 },
  Mystic: { tape: '', pattern: 'grid', round: 20 },
  'Grunge glam': { tape: 'off', pattern: 'grid', round: 12 }
});

function optionFor(questionId, property) {
  const question = PSYCHE_QUESTIONS.find(entry => entry.id === questionId);
  return new Set(question?.choices.map(choice => choice[property]).filter(Boolean) || []);
}

export function createPsychePersonalization(result) {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new TypeError('A completed Psyche Dive result is required');
  }
  if (!optionFor('dream-aesthetic', 'aesthetic').has(result.aesthetic)) {
    throw new RangeError('Psyche Dive result has an unknown aesthetic');
  }
  if (!optionFor('color-palette', 'palette').has(result.palette)) {
    throw new RangeError('Psyche Dive result has an unknown color palette');
  }
  if (!Array.isArray(result.focus) || result.focus.some(value => typeof value !== 'string')) {
    throw new TypeError('Psyche Dive result has invalid focus areas');
  }

  return {
    aesthetic: result.aesthetic,
    palette: result.palette,
    focus: [...result.focus],
    theme: { ...PALETTES[result.palette], ...AESTHETIC_STYLES[result.aesthetic] }
  };
}
