import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ALGORITHM = 'HS256';
const SECONDS = { s: 1, m: 60, h: 60 * 60, d: 24 * 60 * 60 };
const LIFETIME =
  parseInt(env.JWT_ACCESS_EXPIRES_IN, 10) * SECONDS[env.JWT_ACCESS_EXPIRES_IN.at(-1)];

/**
 * Carries who the user is and their active organization, never roles (DEC-002).
 * It never outlives its session.
 */
export function signAccessToken({ userId, organizationId = null, sessionExpiresAt }) {
  const secondsLeft = Math.floor((sessionExpiresAt.getTime() - Date.now()) / 1000);
  return jwt.sign({ organizationId }, env.JWT_ACCESS_SECRET, {
    algorithm: ALGORITHM,
    subject: String(userId),
    expiresIn: Math.min(LIFETIME, secondsLeft),
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: [ALGORITHM] });
}
