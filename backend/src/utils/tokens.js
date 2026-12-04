import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { LIMITS } from '@construction/shared';
import { env } from '../config/env.js';

/** A random secret for a cookie or a link: 32 bytes as 43 base64url characters. */
export function createToken() {
  return randomBytes(32).toString('base64url');
}

/** Tokens are stored only as this hash. */
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

/** Digits for an email. Six of them can be guessed from a plain hash, so see hashCode. */
export function createCode() {
  const { length } = LIMITS.verificationCode;
  return String(randomInt(10 ** length)).padStart(length, '0');
}

/** Email codes are stored only as this hash, which needs the secret. */
export function hashCode(code) {
  return createHmac('sha256', env.VERIFICATION_CODE_SECRET).update(code).digest('hex');
}
