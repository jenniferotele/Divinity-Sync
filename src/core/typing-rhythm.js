export const TARGET_TYPING_WPM = 150;

const SPACE_RELIEF_MS = 25;
const PUNCTUATION_PAUSES_MS = Object.freeze({
  ',': 70,
  ';': 70,
  ':': 70,
  '.': 110
});
const TIMING_VARIATION_MS = 20;

export function createHumanTypingDelays(text, wpm = TARGET_TYPING_WPM, random = Math.random) {
  if (typeof text !== 'string' || text.length === 0) {
    throw new TypeError('Typing text must be a non-empty string');
  }
  if (!Number.isFinite(wpm) || wpm <= 0) {
    throw new RangeError('Typing speed must be a positive number');
  }
  if (typeof random !== 'function') {
    throw new TypeError('Typing rhythm random source must be a function');
  }

  const characters = [...text];
  const targetMsPerCharacter = 60_000 / (wpm * 5);
  const spaceRelief = characters.filter(character => character === ' ').length * SPACE_RELIEF_MS;
  const punctuationPauses = characters.reduce(
    (total, character) => total + (PUNCTUATION_PAUSES_MS[character] || 0),
    0
  );
  const baseDelay = (
    targetMsPerCharacter * characters.length + spaceRelief - punctuationPauses
  ) / characters.length;

  return characters.map(character => {
    const punctuationPause = PUNCTUATION_PAUSES_MS[character] || 0;
    const spaceAdjustment = character === ' ' ? SPACE_RELIEF_MS : 0;
    const variation = (random() * 2 - 1) * TIMING_VARIATION_MS;
    return Math.max(0, baseDelay + punctuationPause - spaceAdjustment + variation);
  });
}
