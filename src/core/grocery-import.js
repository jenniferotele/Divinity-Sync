const HEADERS = new Set(['ingredients', 'grocery list', 'shopping list', 'what you need']);

export function parseGroceryText(value, {
  maxItems = 100,
  maxLength = 200,
  maxTextLength = 20000
} = {}) {
  if (typeof value !== 'string') throw new TypeError('Grocery import text must be a string');
  if (!Number.isSafeInteger(maxItems) || maxItems < 1
    || !Number.isSafeInteger(maxLength) || maxLength < 1
    || !Number.isSafeInteger(maxTextLength) || maxTextLength < 1) {
    throw new TypeError('Grocery import limits must be positive integers');
  }
  if (value.length > maxTextLength) throw new RangeError(`Grocery import text exceeds ${maxTextLength} characters`);

  const parsed = [];
  const seen = new Set();
  for (const rawLine of value.split(/\r?\n/)) {
    const item = rawLine
      .replace(/^\s*(?:[-*•]\s*|\d+[.)]\s+|\[[ x]\]\s*)+/i, '')
      .replace(/^#+\s*/, '')
      .trim();
    if (!item || HEADERS.has(item.toLocaleLowerCase().replace(/:$/, ''))) continue;
    if (item.length > maxLength) throw new RangeError(`Grocery item exceeds ${maxLength} characters`);
    const key = item.replace(/\s+/g, ' ').toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parsed.push(item.replace(/\s+/g, ' '));
    if (parsed.length > maxItems) throw new RangeError(`Grocery import is limited to ${maxItems} items`);
  }
  return parsed;
}
