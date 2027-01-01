import { parseGroceryText } from './grocery-import.js';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BASE64_LENGTH = 2_500_000;

export function validateGroceryScanRequest(value) {
  if (!isRecord(value) || value.consent !== true
    || Object.keys(value).length !== 2 || !Object.hasOwn(value, 'image')) {
    throw new TypeError('Explicit consent is required to scan a grocery photo');
  }
  const image = value.image;
  if (!isRecord(image) || Object.keys(image).length !== 2
    || !IMAGE_TYPES.includes(image.mimeType)
    || typeof image.data !== 'string'
    || image.data.length < 4 || image.data.length > MAX_IMAGE_BASE64_LENGTH
    || image.data.length % 4 !== 0
    || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(image.data)) {
    throw new TypeError('Grocery scan image must be a supported, bounded base64 image');
  }
  return { mimeType: image.mimeType, data: image.data };
}

export function validateGroceryScanResponse(value) {
  if (!isRecord(value) || Object.keys(value).length !== 1 || !Array.isArray(value.items)
    || value.items.length > 100
    || value.items.some(item => typeof item !== 'string' || item.trim().length > 200
      || /[\r\n]/.test(item))) {
    throw new TypeError('Grocery scan response has an invalid shape');
  }
  return { items: parseGroceryText(value.items.join('\n'), { maxItems: 100, maxLength: 200 }) };
}
