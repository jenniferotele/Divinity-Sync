import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAIWelcomePayload,
  validateAIWelcomePayload,
  validateAIWelcomeRequest,
  validateAIWelcomeResponse
} from '../../src/core/ai-welcome.js';

const result = {
  persona: 'Muse',
  activePersona: 'Muse',
  focus: ['Faith & Spirituality', 'Creativity & Hobbies'],
  modifiers: ['Mystic', 'Romantic'],
  aesthetic: 'Mystic',
  palette: 'Jewel-toned',
  tone: { depth: 'deep', humor: 'medium', emoji: 'low', formality: 'warm' },
  axes: { private: 12 },
  answers: { '0': 3 },
  reflection: 'private free text should not be sent'
};

test('builds a minimized AI request without answers or other profile data', () => {
  assert.deepEqual(createAIWelcomePayload(result), {
    persona: 'Muse',
    focus: ['Faith & Spirituality', 'Creativity & Hobbies'],
    modifiers: ['Mystic', 'Romantic'],
    aesthetic: 'Mystic',
    palette: 'Jewel-toned',
    tone: { depth: 'deep', humor: 'medium', emoji: 'low', formality: 'warm' }
  });
});

test('rejects unknown and unapproved fields in AI requests', () => {
  assert.throws(() => validateAIWelcomePayload({
    ...createAIWelcomePayload(result),
    answers: result.answers
  }), /unsupported fields/);
  assert.throws(() => createAIWelcomePayload({ ...result, activePersona: 'Unknown' }), /unknown persona/);
  assert.throws(() => createAIWelcomePayload({
    ...result,
    focus: ['Faith & Spirituality', 'not an approved focus']
  }), /invalid focus areas/);
});

test('requires explicit consent in the server request envelope', () => {
  const preferences = createAIWelcomePayload(result);
  assert.deepEqual(validateAIWelcomeRequest({ consent: true, preferences }), preferences);
  assert.throws(() => validateAIWelcomeRequest({ preferences }), /Explicit consent/);
  assert.throws(() => validateAIWelcomeRequest({ consent: true, preferences, answers: result.answers }), /Explicit consent/);
});

test('validates all five generated welcome slots and rejects unsafe shapes', () => {
  const response = Object.fromEntries(
    ['trust', 'opener', 'insight', 'focus', 'closing'].map(slot => [slot, `A warm ${slot} for you.`])
  );
  assert.deepEqual(validateAIWelcomeResponse(response), response);
  assert.throws(() => validateAIWelcomeResponse({ ...response, extra: 'unexpected' }), /required script format/);
  assert.throws(() => validateAIWelcomeResponse({ ...response, opener: 'short' }), /required script format/);
});
