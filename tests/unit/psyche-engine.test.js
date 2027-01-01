import test from 'node:test';
import assert from 'node:assert/strict';
import {
  choosePersona,
  migratePsycheState,
  scorePsyche,
  validatePsycheAnswers
} from '../../src/core/psyche-engine.js';
import { createPsychePersonalization } from '../../src/core/psyche-personalization.js';
import {
  PSYCHE_QUESTIONS,
  PSYCHE_QUESTIONNAIRE_VERSION
} from '../../src/data/psyche-questions.js';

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
        { personas: { Strategist: 5, Scholar: 4.8 }, modifiers: { Formal: 1 } }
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

test('scores all 32 catalog questions and applies saved preferences', () => {
  assert.equal(PSYCHE_QUESTIONS.length, 32);
  assert.equal(new Set(PSYCHE_QUESTIONS.map(question => question.id)).size, 32);
  const answers = Object.fromEntries(PSYCHE_QUESTIONS.map((question, index) => [
    index,
    question.multiple ? [0, 1, 2] : 0
  ]));

  const result = scorePsyche({ answers });

  assert.equal(result.completed, true);
  assert.deepEqual(result.focus, [
    'Wellness & Fitness',
    'Career & Finance',
    'Love & Relationships'
  ]);
  assert.equal(result.teachingStyle, 'Structured');
  assert.equal(result.nudges, 'enabled');
  assert.equal(result.reflection, 'daily');
  assert.equal(result.aesthetic, 'Coquette');
  assert.equal(result.palette, 'Pastel and soft');
  assert.equal(result.questionnaireVersion, PSYCHE_QUESTIONNAIRE_VERSION);
});

test('requires exactly three focus answers', () => {
  const tooFew = Object.fromEntries(PSYCHE_QUESTIONS.map((question, index) => [
    index,
    question.multiple ? [0, 1] : 0
  ]));
  const tooMany = { ...tooFew, 15: [0, 1, 2, 3] };

  assert.throws(() => scorePsyche({ answers: tooFew }), /at least 3 answers/);
  assert.throws(() => scorePsyche({ answers: tooMany }), /at most 3 answers/);
});

test('maps quiz aesthetic, palette, and focus into editable app settings', () => {
  const answers = Object.fromEntries(PSYCHE_QUESTIONS.map((question, index) => [
    index,
    question.multiple ? [0, 1, 2] : 0
  ]));
  answers[PSYCHE_QUESTIONS.findIndex(question => question.id === 'dream-aesthetic')] = 4;
  answers[PSYCHE_QUESTIONS.findIndex(question => question.id === 'color-palette')] = 1;
  const result = scorePsyche({ answers });
  const personalized = createPsychePersonalization(result);

  assert.equal(personalized.aesthetic, 'Mystic');
  assert.equal(personalized.palette, 'Jewel-toned');
  assert.equal(personalized.theme.pattern, 'grid');
  assert.equal(personalized.theme.o, '#a43d70');
  assert.deepEqual(personalized.focus, result.focus);
  assert.throws(() => createPsychePersonalization({ ...result, palette: 'unknown' }), /unknown color palette/);
});

test('migrates legacy progress and regenerates complete saved results', () => {
  const answers = Object.fromEntries(PSYCHE_QUESTIONS.map((question, index) => [
    index,
    question.multiple ? [0, 1, 2] : 0
  ]));
  const result = scorePsyche({ answers });
  const legacyState = {
    answers,
    current: 31,
    result: { ...result, activePersona: 'Muse', tone: { depth: 'direct', emoji: 'low' } }
  };

  const { state, changed } = migratePsycheState(legacyState);

  assert.equal(changed, true);
  assert.equal(state.questionnaireVersion, PSYCHE_QUESTIONNAIRE_VERSION);
  assert.equal(state.result.persona, 'Muse');
  assert.equal(state.result.tone.depth, 'direct');
  assert.equal(state.result.tone.emoji, 'low');
  assert.equal(state.completed, true);
  assert.equal(Object.hasOwn(state, 'current'), false);
});

test('preserves partial legacy progress and rejects newer questionnaire state', () => {
  const { state } = migratePsycheState({ answers: { 0: 1, 15: [0, 1] } });

  assert.deepEqual(state.answers, { 0: 1, 15: [0, 1] });
  assert.equal(state.questionnaireVersion, PSYCHE_QUESTIONNAIRE_VERSION);
  assert.throws(
    () => migratePsycheState({ questionnaireVersion: PSYCHE_QUESTIONNAIRE_VERSION + 1 }),
    /newer questionnaire version/
  );
});
