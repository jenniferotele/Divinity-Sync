import { FOCUS_PACKS, MODIFIERS, PERSONAS } from '../data/divine-content.js';
import { PSYCHE_QUESTIONS } from '../data/psyche-questions.js';

const TONE_OPTIONS = Object.freeze({
  depth: ['deep', 'direct', 'balanced'],
  humor: ['low', 'medium', 'high'],
  emoji: ['low', 'medium', 'high'],
  formality: ['warm', 'medium', 'formal']
});
const WELCOME_SLOTS = ['trust', 'opener', 'insight', 'focus', 'closing'];
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const answerOption = (id, property) => PSYCHE_QUESTIONS.find(question => question.id === id)
  ?.choices.map(choice => choice[property]).filter(Boolean) || [];
const defaultAesthetic = answerOption('dream-aesthetic', 'aesthetic')[0];
const defaultPalette = answerOption('color-palette', 'palette')[0];

export function createAIWelcomePayload(result) {
  if (!isRecord(result)) throw new TypeError('A completed Psyche Dive result is required');

  const tone = result.tone || {};
  return validateAIWelcomePayload({
    persona: result.activePersona || result.persona,
    focus: result.focus || [],
    modifiers: result.modifiers || [],
    aesthetic: result.aesthetic || defaultAesthetic,
    palette: result.palette || defaultPalette,
    tone: Object.fromEntries(Object.keys(TONE_OPTIONS)
      .map(key => [key, tone[key] || (key === 'formality' ? 'warm' : 'medium')]))
  });
}

export function validateAIWelcomePayload(value) {
  if (!isRecord(value) || Object.keys(value).some(key =>
    !['persona', 'focus', 'modifiers', 'aesthetic', 'palette', 'tone'].includes(key))) {
    throw new TypeError('AI welcome request contains unsupported fields');
  }
  if (typeof value.persona !== 'string' || !Object.hasOwn(PERSONAS, value.persona)) {
    throw new TypeError('AI welcome request has an unknown persona');
  }
  if (!Array.isArray(value.focus) || value.focus.length > 3
    || value.focus.some(item => typeof item !== 'string' || !Object.hasOwn(FOCUS_PACKS, item))
    || new Set(value.focus).size !== value.focus.length) {
    throw new TypeError('AI welcome request has invalid focus areas');
  }
  if (!Array.isArray(value.modifiers) || value.modifiers.length > 2
    || value.modifiers.some(item => typeof item !== 'string' || !Object.hasOwn(MODIFIERS, item))
    || new Set(value.modifiers).size !== value.modifiers.length) {
    throw new TypeError('AI welcome request has invalid style modifiers');
  }
  if (typeof value.aesthetic !== 'string' || !answerOption('dream-aesthetic', 'aesthetic').includes(value.aesthetic)) {
    throw new TypeError('AI welcome request has an invalid aesthetic');
  }
  if (typeof value.palette !== 'string' || !answerOption('color-palette', 'palette').includes(value.palette)) {
    throw new TypeError('AI welcome request has an invalid color palette');
  }
  if (!isRecord(value.tone)
    || Object.keys(value.tone).length !== Object.keys(TONE_OPTIONS).length
    || Object.entries(TONE_OPTIONS).some(([key, options]) =>
      !options.includes(value.tone[key]) || typeof value.tone[key] !== 'string')) {
    throw new TypeError('AI welcome request has invalid tone settings');
  }

  return {
    persona: value.persona,
    focus: [...value.focus],
    modifiers: [...value.modifiers],
    aesthetic: value.aesthetic,
    palette: value.palette,
    tone: { ...value.tone }
  };
}

export function validateAIWelcomeRequest(value) {
  if (!isRecord(value) || value.consent !== true
    || Object.keys(value).length !== 2
    || !Object.hasOwn(value, 'preferences')) {
    throw new TypeError('Explicit consent is required for AI welcome generation');
  }
  return validateAIWelcomePayload(value.preferences);
}

export function validateAIWelcomeResponse(value) {
  if (!isRecord(value) || Object.keys(value).length !== WELCOME_SLOTS.length
    || WELCOME_SLOTS.some(slot => typeof value[slot] !== 'string'
      || value[slot].trim().length < 8 || value[slot].trim().length > 500)) {
    throw new TypeError('AI welcome response does not match the required script format');
  }
  return Object.fromEntries(WELCOME_SLOTS.map(slot => [slot, value[slot].trim()]));
}
