import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGroceryText } from '../../src/core/grocery-import.js';

test('parses pasted bullets and checkboxes, removes headings, and deduplicates items', () => {
  assert.deepEqual(parseGroceryText('Ingredients:\n- Eggs\n2. Greek yogurt\n[x] eggs\n• Spinach\n2.5 cups flour'), [
    'Eggs',
    'Greek yogurt',
    'Spinach',
    '2.5 cups flour'
  ]);
});

test('rejects invalid input and oversized imports', () => {
  assert.throws(() => parseGroceryText(null), /must be a string/);
  assert.throws(() => parseGroceryText('a\nb', { maxItems: 1 }), /limited to 1 items/);
  assert.throws(() => parseGroceryText('x'.repeat(10), { maxLength: 5 }), /exceeds 5 characters/);
  assert.throws(() => parseGroceryText('x'.repeat(10), { maxTextLength: 5 }), /text exceeds 5 characters/);
});
