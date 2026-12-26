import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWelcome } from '../../src/core/welcome-generator.js';

const museResult = {
  persona: 'Muse',
  modifiers: ['Mystic', 'Romantic'],
  focus: ['Faith & Spirituality', 'Creativity & Hobbies', 'Glow-Up & Self-Image'],
  teachingStyle: 'Narrative',
  tone: { depth: 'deep', emoji: 'medium' }
};

test('generates all five welcome slots', () => {
  const script = generateWelcome({
    result: museResult,
    answersSeed: 'quiz-answer-seed'
  });

  for (const slot of ['trust', 'opener', 'insight', 'focus', 'closing']) {
    assert.equal(typeof script[slot], 'string');
    assert.ok(script[slot].length > 0);
  }
  assert.equal(script.persona, 'Muse');
  assert.match(script.focus, /and nurture|, and/);
  assert.doesNotMatch(script.focus, /; and/);
});

test('is deterministic for the same result and seed', () => {
  const first = generateWelcome({ result: museResult, answersSeed: 'same-seed', variant: 2 });
  const second = generateWelcome({ result: museResult, answersSeed: 'same-seed', variant: 2 });
  assert.deepEqual(first, second);
});

test('low emoji level removes pictographic symbols', () => {
  const script = generateWelcome({
    result: { ...museResult, tone: { depth: 'balanced', emoji: 'low' } },
    answersSeed: 'quiet'
  });
  assert.doesNotMatch(script.opener, /[\p{Extended_Pictographic}\uFE0F]/u);
});

test('rejects unknown personas', () => {
  assert.throws(
    () => generateWelcome({ result: museResult, persona: 'Unknown' }),
    /Unknown persona/
  );
});
