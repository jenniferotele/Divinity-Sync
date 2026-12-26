import { FOCUS_PACKS, MODIFIERS, PERSONAS } from '../data/divine-content.js';

function hashSeed(value) {
  return [...String(value)].reduce((hash, character) => ((hash * 31) + character.charCodeAt(0)) >>> 0, 2166136261);
}

function choose(items, seed, variant = 0) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items[(seed + variant) % items.length];
}

function applyEmoji(text, level) {
  if (level === 'low') return text.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim();
  if (level === 'medium') return `${text} ✨`;
  if (level === 'high') return `${text} 🌸✨💖`;
  return text;
}

export function generateWelcome({
  result,
  persona,
  answersSeed = '',
  variant = 0,
  personas = PERSONAS,
  modifiers = MODIFIERS,
  focusPacks = FOCUS_PACKS
}) {
  if (!result || typeof result !== 'object') {
    throw new TypeError('A valid Psyche Dive result is required');
  }

  const personaName = persona || result.activePersona || result.persona || 'Mentor';
  const template = personas[personaName];
  if (!template) throw new RangeError(`Unknown persona: ${personaName}`);

  const seed = hashSeed(`${answersSeed}|${personaName}|${variant}`);
  const opener = choose(template.openers, seed, variant);
  let insight = choose(template.insights, seed >>> 1, variant);

  const modifierText = (result.modifiers || [])
    .filter(name => modifiers[name])
    .map((name, index) => choose(modifiers[name], seed + index * 7, variant));
  if (modifierText.length) insight = `${insight} ${modifierText.join(' ')}`;

  const focusText = (result.focus || [])
    .filter(name => focusPacks[name])
    .slice(0, 3)
    .map(name => focusPacks[name]);

  const trust = result.tone?.depth === 'direct'
    ? 'Thanks for answering so honestly. Everything you shared gives this space a clear starting point. What you share stays private, and you can move at a pace that works for you.'
    : 'Thanks for answering so honestly, love. Everything you shared helps shape this space just for you — and don’t worry, what you share stays private.';

  const focusSummary = focusText.length === 1
    ? focusText[0]
    : focusText.length === 2
      ? `${focusText[0]} and ${focusText[1]}`
      : focusText.length > 2
        ? `${focusText.slice(0, -1).join(', ')}, and ${focusText.at(-1)}`
        : '';
  const focus = focusSummary
    ? `Together, we’ll ${focusSummary}.`
    : 'Together, we’ll build a rhythm that supports the life you’re becoming.';

  const closing = `${choose(template.closers, seed >>> 2, variant)} Welcome to Divinity Sync: My Life OS — an ecosystem where your soul can thrive.`;
  const emojiLevel = result.tone?.emoji || 'medium';

  return {
    trust: applyEmoji(trust, emojiLevel),
    opener: applyEmoji(opener, emojiLevel),
    insight: applyEmoji(insight, emojiLevel),
    focus: applyEmoji(focus, emojiLevel),
    closing: applyEmoji(closing, emojiLevel),
    persona: personaName,
    modifiers: result.modifiers || [],
    teachingStyle: result.teachingStyle || null
  };
}
