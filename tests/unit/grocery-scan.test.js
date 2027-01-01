import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateGroceryScanRequest,
  validateGroceryScanResponse
} from '../../src/core/grocery-scan.js';

test('requires explicit consent and only accepts bounded common image types', () => {
  const image = { mimeType: 'image/jpeg', data: 'YWJj' };
  assert.deepEqual(validateGroceryScanRequest({ consent: true, image }), image);
  assert.throws(() => validateGroceryScanRequest({ image }), /Explicit consent/);
  assert.throws(() => validateGroceryScanRequest({ consent: true, image: { ...image, mimeType: 'image/svg+xml' } }), /supported/);
  assert.throws(() => validateGroceryScanRequest({ consent: true, image: { ...image, data: 'not base64' } }), /supported/);
});

test('normalizes and deduplicates OCR output while rejecting unsafe shapes', () => {
  assert.deepEqual(validateGroceryScanResponse({ items: ['Eggs', '  eggs ', '2.5 cups flour'] }), {
    items: ['Eggs', '2.5 cups flour']
  });
  assert.throws(() => validateGroceryScanResponse({ items: ['x'.repeat(201)] }), /invalid shape/);
  assert.throws(() => validateGroceryScanResponse({ items: ['one\ntwo'] }), /invalid shape/);
});
