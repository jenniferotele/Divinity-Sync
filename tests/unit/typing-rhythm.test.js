import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHumanTypingDelays,
  TARGET_TYPING_WPM
} from '../../src/core/typing-rhythm.js';

test('matches the requested typing pace across text with spaces and punctuation', () => {
  const text = 'Hi, friend.';
  const delays = createHumanTypingDelays(text, TARGET_TYPING_WPM, () => 0.5);
  const elapsed = delays.reduce((total, delay) => total + delay, 0);
  const expected = text.length * 60_000 / (TARGET_TYPING_WPM * 5);

  assert.ok(Math.abs(elapsed - expected) < 1e-8);
});

test('types spaces faster and pauses naturally at punctuation', () => {
  const delays = createHumanTypingDelays('Hi, friend.', TARGET_TYPING_WPM, () => 0.5);

  assert.ok(delays[3] < delays[0]);
  assert.ok(delays[2] > delays[0]);
  assert.ok(delays.at(-1) > delays[2]);
});

test('rejects empty text and invalid speeds', () => {
  assert.throws(() => createHumanTypingDelays(''), /non-empty string/);
  assert.throws(() => createHumanTypingDelays('Hi', 0), /positive number/);
});
