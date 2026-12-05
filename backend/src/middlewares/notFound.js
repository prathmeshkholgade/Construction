import { ExpressError } from '../utils/ExpressError.js';

export function notFound(_req, _res, next) {
  next(new ExpressError('NOT_FOUND'));
}
