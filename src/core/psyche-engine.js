import { FOCUS_PACKS, MODIFIERS, PERSONAS } from '../data/divine-content.js';

export const PSYCHE_SCHEMA_VERSION = 1;

function mergeScores(target, values = {}) {
  for (const [key, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) continue;
    target[key] = (target[key] || 0) + value;
  }
  return target;
}

function normalizeAnswers(answers) {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(answers).filter(([key]) => /^\d+$/.test(key))
  );
}

export function validatePsycheAnswers(questions, answers, { requireComplete = false } = {}) {
  const normalized = normalizeAnswers(answers);
  const errors = [];

  for (let index = 0; index < questions.length; index++) {
    const question = questions[index];
    const value = normalized[index];
    const multiple = question?.multiple === true;
    const maxSelections = question?.maxSelections || 1;

    if (value === undefined) {
      if (requireComplete) errors.push(`Question ${index + 1} is unanswered`);
      continue;
    }

    const selections = multiple ? (Array.isArray(value) ? value : []) : [value];
    if (multiple && selections.length === 0) {
      if (requireComplete) errors.push(`Question ${index + 1} needs at least one answer`);
      continue;
    }
    if (multiple && selections.length > maxSelections) {
      errors.push(`Question ${index + 1} allows at most ${maxSelections} answers`);
    }

    for (const selection of selections) {
      if (!Number.isInteger(selection) || !question.choices?.[selection]) {
        errors.push(`Question ${index + 1} has an invalid choice`);
        break;
      }
    }
  }

  return { valid: errors.length === 0, errors, answers: normalized };
}

export function scorePsyche({ questions, answers, personas = PERSONAS, modifiers = MODIFIERS, focusPacks = FOCUS_PACKS, tieWindow = 10 }) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new TypeError('Psyche Dive requires a non-empty question catalog');
  }

  const validation = validatePsycheAnswers(questions, answers, { requireComplete: false });
  if (!validation.valid) {
    throw new RangeError(validation.errors.join('; '));
  }

  const axes = {};
  const personaScores = {};
  const modifierScores = {};
  const focusAreas = [];
  let teachingStyle = null;
  let nudges = null;
  let reflection = null;

  for (let index = 0; index < questions.length; index++) {
    const question = questions[index];
    const value = validation.answers[index];
    if (value === undefined) continue;

    const selections = question.multiple ? (Array.isArray(value) ? value : []) : [value];
    for (const selection of selections) {
      const choice = question.choices[selection];
      if (!choice) continue;
      mergeScores(axes, choice.axes);
      mergeScores(personaScores, choice.personas);
      mergeScores(modifierScores, choice.modifiers);
      if (choice.focus && focusPacks[choice.focus]) focusAreas.push(choice.focus);
      if (choice.teachingStyle) teachingStyle = choice.teachingStyle;
      if (choice.nudges) nudges = choice.nudges;
      if (choice.reflection) reflection = choice.reflection;
    }
  }

  const personaNames = Object.keys(personas);
  const personaRanking = personaNames
    .map(name => ({ name, score: personaScores[name] || 0 }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  const highest = personaRanking[0]?.score || 0;
  const rankedMatches = personaRanking.map(entry => {
    const match = highest === 0 ? 20 : Math.max(20, Math.round((entry.score / highest) * 100));
    return { ...entry, match };
  });

  const topPersona = rankedMatches[0];
  const closeMatches = rankedMatches.filter((entry, index) =>
    index === 0 || Math.abs(entry.score - topPersona.score) <= tieWindow
  );

  const modifierRanking = Object.keys(modifiers)
    .map(name => ({ name, score: modifierScores[name] || 0 }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  const selectedModifiers = modifierRanking.slice(0, 2).map(entry => entry.name);
  if (selectedModifiers.length === 0) {
    selectedModifiers.push((axes.Depth || 0) >= (axes.Logic || 0) ? 'Serene' : 'Formal');
  }

  const uniqueFocus = [...new Set(focusAreas)];
  const topPersonaName = topPersona?.name || 'Mentor';

  return {
    schemaVersion: PSYCHE_SCHEMA_VERSION,
    axes,
    personas: rankedMatches,
    persona: topPersonaName,
    tieChoices: closeMatches.slice(0, 3).map(entry => entry.name),
    modifiers: selectedModifiers,
    focus: uniqueFocus.slice(0, 3),
    teachingStyle,
    nudges,
    reflection,
    completed: Object.keys(validation.answers).length > 0
  };
}

export function choosePersona(result, personaName) {
  if (!result || !Array.isArray(result.personas)) {
    throw new TypeError('A valid Psyche Dive result is required');
  }
  if (!result.personas.some(entry => entry.name === personaName)) {
    throw new RangeError('Persona is not in the result ranking');
  }
  return { ...result, persona: personaName, activePersona: personaName };
}
