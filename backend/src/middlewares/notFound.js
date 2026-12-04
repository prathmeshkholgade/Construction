import { AppError } from '../utils/AppError.js';

export function notFound(_req, _res, next) {
  next(new AppError('NOT_FOUND'));
}
