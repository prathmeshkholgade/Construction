import { LIMITS } from './limits.js';
import { commonMessages } from './messages/common.messages.js';

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_MAX_BYTES = LIMITS.image.maxMegabytes * 1024 * 1024;

/**
 * Checks a profile photo or logo. Takes a browser File, or { type, size } in the API.
 * Returns the message to show, or null when the image is accepted.
 */
export function checkImage({ type, size }) {
  if (!IMAGE_MIME_TYPES.includes(type)) return commonMessages.image.invalidType;
  if (size > IMAGE_MAX_BYTES) return commonMessages.image.tooLarge;
  return null;
}
