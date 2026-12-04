import rateLimit from 'express-rate-limit';
import { ExpressError } from '../utils/ExpressError.js';

export function createRateLimiter({ windowMs, limit }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new ExpressError('TOO_MANY_REQUESTS')),
  });
}
