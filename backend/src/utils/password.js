import bcrypt from 'bcrypt';
import { env } from '../config/env.js';

// bcrypt ignores everything after 72 bytes, so longer passwords must be rejected, not cut.
export const BCRYPT_MAX_BYTES = 72;

export async function hashPassword(password) {
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    throw new RangeError(`Password is longer than ${BCRYPT_MAX_BYTES} bytes`);
  }
  return bcrypt.hash(password, env.BCRYPT_ROUNDS);
}

export async function comparePassword(password, hash) {
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) return false;
  return bcrypt.compare(password, hash);
}
