import { checkImage, commonMessages, IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from '../index.js';

test.each(IMAGE_MIME_TYPES)('accepts %s of exactly 5 MB', (type) => {
  expect(IMAGE_MAX_BYTES).toBe(5242880);
  expect(checkImage({ type, size: IMAGE_MAX_BYTES })).toBeNull();
});

test('rejects a larger image and other types', () => {
  expect(checkImage({ type: 'image/png', size: IMAGE_MAX_BYTES + 1 })).toBe(
    commonMessages.image.tooLarge,
  );
  for (const type of ['image/svg+xml', 'image/gif', 'application/pdf', '']) {
    expect(checkImage({ type, size: 1 })).toBe(commonMessages.image.invalidType);
  }
});
