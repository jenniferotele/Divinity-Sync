import { FOCUS_PACKS, MODIFIERS, PERSONAS } from '../data/divine-content.js';
import { PSYCHE_QUESTIONS, PSYCHE_QUESTIONNAIRE_VERSION } from '../data/psyche-questions.js';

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
  if (!Array.isArray(questions) || questions.length === 0) {
    return { valid: false, errors: ['Question catalog is unavailable'], answers: {} };
  }

  const normalized = normalizeAnswers(answers);
  const errors = [];

  for (let index = 0; index < questions.length; index++) {
    const question = questions[index];
    if (!question || !Array.isArray(question.choices) || question.choices.length === 0) {
      errors.push(`Question ${index + 1} has no choices`);
      continue;
    }

    const value = normalized[index];
    const multiple = question?.multiple === true;
    const minSelections = question?.minSelections ?? (multiple ? 0 : 1);
    const maxSelections = question?.maxSelections ?? 1;

    if (value === undefined) {
      if (requireComplete) errors.push(`Question ${index + 1} is unanswered`);
      continue;
    }

    const selections = multiple ? (Array.isArray(value) ? value : []) : [value];
    if (multiple && selections.length < minSelections && requireComplete) {
      errors.push(`Question ${index + 1} needs at least ${minSelections} answers`);
    }
    if (multiple && selections.length > maxSelections) {
      errors.push(`Question ${index + 1} allows at most ${maxSelections} answers`);
    }
    if (multiple && new Set(selections).size !== selections.length) {
      errors.push(`Question ${index + 1} contains duplicate answers`);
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

export function scorePsyche({
  questions = PSYCHE_QUESTIONS,
  answers,
  personas = PERSONAS,
  modifiers = MODIFIERS,
  focusPacks = FOCUS_PACKS,
  tieWindow = 10,
  requireComplete = true
}) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new TypeError('Psyche Dive requires a non-empty question catalog');
  }

  const validation = validatePsycheAnswers(questions, answers, { requireComplete });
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
  let aesthetic = null;
  let palette = null;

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
      if (choice.aesthetic) aesthetic = choice.aesthetic;
      if (choice.palette) palette = choice.palette;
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
    index === 0 || Math.abs(entry.match - topPersona.match) <= tieWindow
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
  const depth = axes.Depth || 0;
  const logic = axes.Logic || 0;
  const playfulness = axes.Playfulness || 0;
  const glam = axes.Glam || 0;
  const directness = axes.Directness || 0;
  const playfulModifierScore = modifierScores.Playful || 0;
  const tone = {
    depth: depth >= 5 ? 'deep' : logic >= 5 ? 'direct' : 'balanced',
    humor: playfulness + directness >= 5 ? 'high' : 'medium',
    emoji: playfulness + glam >= 6 ? 'high' : playfulModifierScore > 1 ? 'medium' : 'low',
    formality: logic >= depth ? 'medium' : 'warm'
  };

  return {
    schemaVersion: PSYCHE_SCHEMA_VERSION,
    questionnaireVersion: PSYCHE_QUESTIONNAIRE_VERSION,
    axes,
    personas: rankedMatches,
    persona: topPersonaName,
    tieChoices: closeMatches.slice(0, 3).map(entry => entry.name),
    modifiers: selectedModifiers,
    focus: uniqueFocus.slice(0, 3),
    teachingStyle,
    nudges,
    reflection,
    aesthetic,
    palette,
    tone,
    completed: requireComplete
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

export function migratePsycheState(value, questions = PSYCHE_QUESTIONS) {
  const isRecord = input => input !== null && typeof input === 'object' && !Array.isArray(input);
  const original = isRecord(value) ? value : {};
  const previous = JSON.stringify(original);
  const oldQuestionnaireVersion = Number(original.questionnaireVersion || 0);

  if (oldQuestionnaireVersion > PSYCHE_QUESTIONNAIRE_VERSION) {
    throw new RangeError('Saved Psyche Dive data was created by a newer questionnaire version');
  }

  const candidateAnswers = normalizeAnswers(original.answers);
  const answers = {};
  for (const [key, answer] of Object.entries(candidateAnswers)) {
    const index = Number(key);
    const question = questions[index];
    if (!question) continue;
    const selections = question.multiple ? (Array.isArray(answer) ? answer : []) : [answer];
    const valid = selections.length <= (question.maxSelections ?? 1)
      && new Set(selections).size === selections.length
      && selections.every(selection => Number.isInteger(selection) && question.choices[selection]);
    if (valid && (question.multiple || Number.isInteger(answer))) {
      answers[index] = question.multiple ? [...selections] : answer;
    }
  }

  const migrated = {
    ...original,
    schemaVersion: PSYCHE_SCHEMA_VERSION,
    questionnaireVersion: PSYCHE_QUESTIONNAIRE_VERSION,
    answers
  };
  const complete = validatePsycheAnswers(questions, answers, { requireComplete: true }).valid;

  if (original.result?.completed && complete) {
    const result = scorePsyche({ questions, answers });
    const preferredPersona = original.result.activePersona || original.result.persona;
    const selected = result.personas.some(entry => entry.name === preferredPersona)
      ? choosePersona(result, preferredPersona)
      : result;
    const savedTone = isRecord(original.result.tone) ? original.result.tone : {};
    selected.tone = {
      ...selected.tone,
      ...Object.fromEntries(['depth', 'humor', 'emoji', 'formality']
        .filter(key => ['depth', 'humor', 'emoji', 'formality'].includes(key) && typeof savedTone[key] === 'string')
        .map(key => [key, savedTone[key]]))
    };
    selected.era = original.result.era || `${selected.activePersona || selected.persona} Era`;
    migrated.result = selected;
    delete migrated.current;
  } else if (original.result?.completed) {
    delete migrated.result;
  }

  migrated.completed = Boolean(migrated.result?.completed);

  if (!migrated.result?.completed) {
    const current = Number.isInteger(original.current) && original.current >= 0 && original.current < questions.length
      ? original.current
      : questions.findIndex((entry, index) => {
        const answer = answers[index];
        return entry.multiple
          ? !Array.isArray(answer) || answer.length !== entry.minSelections
          : answer === undefined;
      });
    migrated.current = current < 0 ? questions.length - 1 : current;
  }

  return {
    state: migrated,
    changed: JSON.stringify(migrated) !== previous
  };
}
