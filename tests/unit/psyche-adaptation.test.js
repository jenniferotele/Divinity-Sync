import test from 'node:test';
import assert from 'node:assert/strict';
import { createPsycheAdaptation } from '../../src/core/psyche-adaptation.js';

test('turns quiz results into stable private app preferences', () => {
  const adaptation = createPsycheAdaptation({
    completed: true,
    persona: 'Strategist',
    activePersona: 'Strategist',
    focus: ['Career & Finance', 'Organization & Productivity'],
    modifiers: ['Formal'],
    axes: { Structure: 4, Logic: 4, Comfort: 1, Directness: 5 },
    teachingStyle: 'step-by-step',
    reflection: 'weekly',
    nudges: 'gentle'
  });

  assert.equal(adaptation.encouragement, 'direct');
  assert.equal(adaptation.planningStyle, 'structured');
  assert.equal(adaptation.missionStyle, 'tactical-and-efficient');
  assert.equal(adaptation.missionLimit, 3);
  assert.deepEqual(adaptation.defaultPageOrder.slice(0, 5), [
    'Money', 'Career', 'Missions', 'Today', 'Calendar'
  ]);
});

test('uses gentle adaptation for comfort-oriented results', () => {
  const adaptation = createPsycheAdaptation({
    completed: true,
    persona: 'Comforter',
    focus: ['Faith & Spirituality'],
    modifiers: ['Serene', 'Romantic'],
    axes: { Comfort: 5, Depth: 4, Flexibility: 2 }
  });

  assert.equal(adaptation.encouragement, 'gentle');
  assert.equal(adaptation.reminderStyle, 'soft');
  assert.equal(adaptation.missionStyle, 'gentle-and-healing');
  assert.equal(adaptation.missionLimit, 2);
  assert.equal(adaptation.journalPrompt, 'What can I meet with kindness today?');
});

test('rejects incomplete or malformed quiz results', () => {
  assert.throws(() => createPsycheAdaptation({ completed: false }), /completed Psyche Dive/);
  assert.throws(() => createPsycheAdaptation({ completed: true, focus: 'Money' }), /focus areas/);
});
