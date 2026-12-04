import { createHash, randomBytes } from 'node:crypto';

/** A random secret for a cookie or a link: 32 bytes as 43 base64url characters. */
export function createToken() {
  return randomBytes(32).toString('base64url');
}

/** Tokens are stored only as this hash. */
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
