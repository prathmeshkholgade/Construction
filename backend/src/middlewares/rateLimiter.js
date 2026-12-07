import rateLimit from 'express-rate-limit';
import { ExpressError } from '../utils/ExpressError.js';

/** Counts per IP address, in the memory of this process. Other options: express-rate-limit. */
export function createRateLimiter({ windowMs, limit, ...options }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new ExpressError('TOO_MANY_REQUESTS')),
    ...options,
  });
}

/** Requests per logged-in user per minute on the app's data routes (project module, stage 8). */
export const REQUESTS_PER_USER_PER_MINUTE = 300;

/**
 * One counter per logged-in user, shared by every router that uses this middleware (one instance,
 * one store), so a user's requests to /projects and /projects/:projectId/structure count together.
 * Put it after authenticate: the key is the user id.
 */
export const limitRequestsPerUser = createRateLimiter({
  windowMs: 60 * 1000,
  limit: REQUESTS_PER_USER_PER_MINUTE,
  keyGenerator: (req) => `user:${req.auth.user.id}`,
});
