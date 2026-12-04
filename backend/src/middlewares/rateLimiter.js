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
