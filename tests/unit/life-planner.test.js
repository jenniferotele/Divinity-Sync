import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLifePlan, buildLifeStream } from '../../src/core/life-planner.js';

test('builds a prioritized plan from current finance, mission, task, and grocery data', () => {
  const plan = buildLifePlan({
    today: '2026-12-28',
    focus: ['Career & Finance'],
    safeToSpend: -25,
    bills: [{ due: '2026-12-30', amount: 40 }],
    missions: [{ id: 'm1', title: 'Review budget', status: 'open', due: '2026-12-27' }],
    tasks: [{ id: 't1', title: 'Check the account', done: false }],
    groceries: [{ name: 'Oats', got: false }]
  });

  assert.deepEqual(plan.map(item => item.id), [
    'protect-budget',
    'review-bills',
    'mission:m1',
    'task:t1',
    'check-groceries'
  ]);
  assert.match(plan[2].reason, /change its date/);
  assert.match(plan[3].reason, /Career & Finance/);
});

test('does not expose journal text in the derived LifeStream', () => {
  const events = buildLifeStream({
    logs: { journal: [{ id: 'j1', date: '2026-12-28', text: 'private journal words' }] },
    done: { '2026-12-27': { task1: 'Meditate' } },
    tx: [{ id: 'tx1', date: '2026-12-28', type: 'needs', amt: 10, note: 'private note' }]
  });

  assert.deepEqual(events.map(event => event.title), [
    'Money activity · $10.00',
    'Journal entry saved',
    'Routine completed: Meditate'
  ]);
  assert.equal(JSON.stringify(events).includes('private journal words'), false);
  assert.equal(JSON.stringify(events).includes('private note'), false);
});

test('rejects invalid planning inputs and timeline limits', () => {
  assert.throws(() => buildLifePlan({ today: 'today' }), /YYYY-MM-DD/);
  assert.throws(() => buildLifePlan({ today: '2026-02-31' }), /YYYY-MM-DD/);
  assert.throws(() => buildLifePlan({ today: '2026-12-28', tasks: {} }), /Tasks must be a list/);
  assert.throws(() => buildLifeStream({}, { limit: 0 }), /limit must be an integer/);
});

test('adapts planning suggestions to mission pacing and cross-feature priorities', () => {
  const plan = buildLifePlan({
    today: '2026-12-28',
    focus: ['Career & Finance', 'Wellness & Fitness', 'Love & Relationships'],
    adaptation: { missionLimit: 1 },
    missions: [
      { id: 'm1', title: 'Apply', status: 'open' },
      { id: 'm2', title: 'Train', status: 'open' }
    ],
    career: [{ title: 'Application' }],
    wellness: [{ title: 'Sleep log' }],
    relationships: [{ title: 'Call friend' }]
  });

  assert(plan.some(item => item.id === 'mission-pacing'));
  assert(plan.some(item => item.destination === 'Career'));
  assert(plan.some(item => item.destination === 'Wellness'));
  assert(plan.some(item => item.destination === 'Relationships'));
});
