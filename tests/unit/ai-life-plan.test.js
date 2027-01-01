import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAILifePlanPayload,
  validateAILifePlanPayload,
  validateAILifePlanRequest,
  validateAILifePlanResponse
} from '../../src/core/ai-life-plan.js';

const result = {
  persona: 'Muse',
  activePersona: 'Muse',
  focus: ['Career & Finance', 'Organization & Productivity'],
  aesthetic: 'Cottagecore',
  palette: 'Pastel and soft'
};
const summary = {
  safeToSpend: 125.5,
  billsDueWithin7Days: 2,
  billsDueWithin7DaysTotal: 80,
  groceryItemsRemaining: 4,
  groceryEstimate: 45.25,
  openTasks: 3,
  openMissions: 1,
  appointmentsToday: 0
};

test('creates a minimized life-plan context from only explicit summary fields', () => {
  const payload = createAILifePlanPayload(result, summary);
  assert.deepEqual(payload, {
    persona: 'Muse',
    focus: ['Career & Finance', 'Organization & Productivity'],
    aesthetic: 'Cottagecore',
    palette: 'Pastel and soft',
    summary
  });
  assert.equal(JSON.stringify(payload).includes('journal'), false);
  assert.throws(() => validateAILifePlanPayload({ ...payload, journal: 'private' }), /unsupported fields/);
});

test('requires explicit consent and validates summary counts and totals', () => {
  const context = createAILifePlanPayload(result, summary);
  assert.deepEqual(validateAILifePlanRequest({ consent: true, context }), context);
  assert.throws(() => validateAILifePlanRequest({ context }), /Explicit consent/);
  assert.throws(() => validateAILifePlanPayload({
    ...context,
    summary: { ...summary, appointmentsToday: -1 }
  }), /invalid planning summary/);
});

test('validates generated suggestions and limits actions to private app pages', () => {
  const response = { items: [{
    title: 'Review the next bill',
    reason: 'Two bills are due soon, so check their dates and totals.',
    destination: 'Money'
  }] };
  assert.deepEqual(validateAILifePlanResponse(response), response);
  assert.throws(() => validateAILifePlanResponse({
    items: [{ ...response.items[0], destination: 'External payment' }]
  }), /invalid suggestion/);
});
