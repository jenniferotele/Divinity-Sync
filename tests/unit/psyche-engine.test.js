import test from 'node:test';
import assert from 'node:assert/strict';
import { choosePersona, scorePsyche, validatePsycheAnswers } from '../../src/core/psyche-engine.js';

const questions = [
  {
    id: 'approach',
    choices: [
      { axes: { Logic: 3 }, personas: { Strategist: 3, Scholar: 2 }, modifiers: { Formal: 2 } },
      { axes: { Depth: 3 }, personas: { Comforter: 3, Muse: 2 }, modifiers: { Serene: 2 } }
    ]
  },
  {
    id: 'top-goals',
    multiple: true,
    maxSelections: 3,
    choices: [
      { focus: 'Career & Finance' },
      { focus: 'Faith & Spirituality' },
      { focus: 'Wellness & Fitness' },
      { focus: 'Creativity & Hobbies' }
    ]
  },
  {
    id: 'learning',
    choices: [
      { teachingStyle: 'Structured' },
      { teachingStyle: 'Narrative' }
    ]
  }
];

test('ranks personas and applies persona weights', () => {
  const result = scorePsyche({
    questions,
    answers: { 0: 0, 1: [0, 1, 2], 2: 0 }
  });

  assert.equal(result.persona, 'Strategist');
  assert.ok(result.personas.every((entry, index, ranking) =>
    index === 0 || entry.score <= ranking[index - 1].score
  ));
  assert.deepEqual(result.modifiers, ['Formal']);
  assert.deepEqual(result.focus, ['Career & Finance', 'Faith & Spirituality', 'Wellness & Fitness']);
  assert.equal(result.teachingStyle, 'Structured');
});

test('uses the tie window for persona choices', () => {
  const tiedQuestions = [
    {
      choices: [
        { personas: { Strategist: 5, Scholar: 4 }, modifiers: { Formal: 1 } }
      ]
    }
  ];
  const result = scorePsyche({ questions: tiedQuestions, answers: { 0: 0 }, tieWindow: 10 });
  assert.equal(result.persona, 'Strategist');
  assert.ok(result.tieChoices.includes('Scholar'));
});

test('allows switching to any ranked persona', () => {
  const result = scorePsyche({ questions, answers: { 0: 1, 1: [0], 2: 1 } });
  const switched = choosePersona(result, 'Muse');
  assert.equal(switched.activePersona, 'Muse');
  assert.equal(switched.persona, 'Muse');
});

test('rejects invalid and over-selected answers', () => {
  const invalidChoice = validatePsycheAnswers(questions, { 0: 99 });
  assert.equal(invalidChoice.valid, false);

  const tooMany = validatePsycheAnswers(questions, { 1: [0, 1, 2, 3] });
  assert.equal(tooMany.valid, false);
});

test('reports incomplete answers when completion is required', () => {
  const incomplete = validatePsycheAnswers(questions, { 0: 0 }, { requireComplete: true });
  assert.equal(incomplete.valid, false);
  assert.ok(incomplete.errors.some(error => error.includes('unanswered')));
});
