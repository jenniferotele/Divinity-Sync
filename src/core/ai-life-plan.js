import { FOCUS_PACKS, PERSONAS } from '../data/divine-content.js';
import { PSYCHE_QUESTIONS } from '../data/psyche-questions.js';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const answerOption = (id, property) => PSYCHE_QUESTIONS.find(question => question.id === id)
  ?.choices.map(choice => choice[property]).filter(Boolean) || [];
const DESTINATIONS = ['Today', 'Money', 'Kitchen', 'Missions', 'Calendar'];
const SUMMARY_FIELDS = Object.freeze({
  safeToSpend: { min: -100000000, max: 100000000 },
  billsDueWithin7Days: { integer: true, min: 0, max: 1000 },
  billsDueWithin7DaysTotal: { min: 0, max: 100000000 },
  groceryItemsRemaining: { integer: true, min: 0, max: 1000 },
  groceryEstimate: { min: 0, max: 100000000 },
  openTasks: { integer: true, min: 0, max: 1000 },
  openMissions: { integer: true, min: 0, max: 1000 },
  appointmentsToday: { integer: true, min: 0, max: 1000 }
});

export function createAILifePlanPayload(result, summary) {
  if (!isRecord(result)) throw new TypeError('A completed Psyche Dive result is required');
  return validateAILifePlanPayload({
    persona: result.activePersona || result.persona,
    focus: result.focus || [],
    aesthetic: result.aesthetic || answerOption('dream-aesthetic', 'aesthetic')[0],
    palette: result.palette || answerOption('color-palette', 'palette')[0],
    summary
  });
}

export function validateAILifePlanPayload(value) {
  if (!isRecord(value) || Object.keys(value).length !== 5
    || Object.keys(value).some(key => !['persona', 'focus', 'aesthetic', 'palette', 'summary'].includes(key))) {
    throw new TypeError('AI life-plan request contains unsupported fields');
  }
  if (typeof value.persona !== 'string' || !Object.hasOwn(PERSONAS, value.persona)) {
    throw new TypeError('AI life-plan request has an unknown persona');
  }
  if (!Array.isArray(value.focus) || value.focus.length > 3
    || value.focus.some(item => typeof item !== 'string' || !Object.hasOwn(FOCUS_PACKS, item))
    || new Set(value.focus).size !== value.focus.length) {
    throw new TypeError('AI life-plan request has invalid focus areas');
  }
  if (!answerOption('dream-aesthetic', 'aesthetic').includes(value.aesthetic)
    || !answerOption('color-palette', 'palette').includes(value.palette)) {
    throw new TypeError('AI life-plan request has invalid style preferences');
  }
  if (!isRecord(value.summary)
    || Object.keys(value.summary).length !== Object.keys(SUMMARY_FIELDS).length
    || Object.entries(SUMMARY_FIELDS).some(([key, range]) => {
      const number = value.summary[key];
      return typeof number !== 'number' || !Number.isFinite(number)
        || number < range.min || number > range.max
        || (range.integer && !Number.isSafeInteger(number));
    })) {
    throw new TypeError('AI life-plan request has an invalid planning summary');
  }

  return {
    persona: value.persona,
    focus: [...value.focus],
    aesthetic: value.aesthetic,
    palette: value.palette,
    summary: Object.fromEntries(Object.keys(SUMMARY_FIELDS).map(key => [key, value.summary[key]]))
  };
}

export function validateAILifePlanRequest(value) {
  if (!isRecord(value) || value.consent !== true
    || Object.keys(value).length !== 2 || !Object.hasOwn(value, 'context')) {
    throw new TypeError('Explicit consent is required for AI life-plan generation');
  }
  return validateAILifePlanPayload(value.context);
}

export function validateAILifePlanResponse(value) {
  if (!isRecord(value) || Object.keys(value).length !== 1 || !Array.isArray(value.items)
    || value.items.length < 1 || value.items.length > 5) {
    throw new TypeError('AI life-plan response has an invalid shape');
  }
  return {
    items: value.items.map(item => {
      if (!isRecord(item) || Object.keys(item).length !== 3
        || Object.keys(item).some(key => !['title', 'reason', 'destination'].includes(key))
        || typeof item.title !== 'string' || item.title.trim().length < 4 || item.title.trim().length > 100
        || typeof item.reason !== 'string' || item.reason.trim().length < 8 || item.reason.trim().length > 300
        || !DESTINATIONS.includes(item.destination)) {
        throw new TypeError('AI life-plan response contains an invalid suggestion');
      }
      return { title: item.title.trim(), reason: item.reason.trim(), destination: item.destination };
    })
  };
}
