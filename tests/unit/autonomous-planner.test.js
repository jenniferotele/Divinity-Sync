import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCompletionPatterns,
  calculateEfficiencyScore,
  createAutonomousPlan
} from '../../src/core/autonomous-planner.js';

const state = () => ({
  lists: {
    daily: [
      { id: 'walk', text: 'Walk' },
      { id: 'study', text: 'Study' }
    ]
  },
  done: {
    '2026-12-28': { walk: 'Walk', study: 'Study' },
    '2026-12-27': { walk: 'Walk' },
    '2026-12-26': { walk: 'Walk' },
    '2026-12-25': { study: 'Study' }
  },
  missions: [
    { id: 'm1', title: 'Apply', status: 'done' },
    { id: 'm2', title: 'Walk', status: 'open' }
  ]
});

test('analyzes completion history and best weekdays deterministically', () => {
  const patterns = analyzeCompletionPatterns(state(), {
    today: '2026-12-28',
    windowDays: 28
  });

  assert.equal(patterns.today, '2026-12-28');
  assert.equal(patterns.windowDays, 28);
  assert.equal(patterns.bestWindows[0].completed >= 1, true);
  assert.equal(typeof patterns.consistency, 'number');
  assert.ok(patterns.consistency >= 0 && patterns.consistency <= 1);
});

test('scores efficiency and identifies overloaded mission counts', () => {
  const stateValue = {
    ...state(),
    missions: [1, 2, 3, 4].map(id => ({ id, title: `Mission ${id}`, status: 'open' }))
  };
  const patterns = analyzeCompletionPatterns(stateValue, { today: '2026-12-28', windowDays: 28 });
  const efficiency = calculateEfficiencyScore(stateValue, patterns);

  assert.equal(typeof efficiency.score, 'number');
  assert.ok(efficiency.score >= 0 && efficiency.score <= 100);
  assert.equal(efficiency.openMissionCount, 4);
  assert.ok(efficiency.overloadRatio > 1);
  assert.ok(efficiency.components.balance < 10);
});

test('enters recovery mode after a large recent drop and limits missions', () => {
  const stateValue = state();
  stateValue.done = {};
  for (let day = 21; day <= 27; day++) {
    stateValue.done[`2026-12-${String(day).padStart(2, '0')}`] = { walk: 'Walk' };
  }
  stateValue.done['2026-12-28'] = {};
  stateValue.missions = [1, 2, 3].map(id => ({ id, title: `Mission ${id}`, status: 'open' }));

  const plan = createAutonomousPlan(stateValue, {
    today: '2026-12-28',
    adaptation: { missionLimit: 1 }
  });

  assert.equal(plan.recoveryMode, true);
  assert(plan.actions.some(action => action.id === 'reset-one-step'));
  assert(plan.actions.some(action => action.id === 'limit-missions'));
  assert.equal(plan.actions.some(action => /private|diagnose|AI/i.test(JSON.stringify(action))), false);
});

test('rejects invalid profile and analysis windows', () => {
  assert.throws(() => createAutonomousPlan(null), /requires a profile/);
  assert.throws(() => analyzeCompletionPatterns({}, { today: '2026-12-28', windowDays: 3 }), /window must be/);
  assert.throws(() => analyzeCompletionPatterns({}, { today: 'not-a-date' }), /YYYY-MM-DD/);
});
