import { commonMessages } from '@construction/shared';
import multer from 'multer';
import { ConnectionError, ForeignKeyConstraintError, UniqueConstraintError } from 'sequelize';
import { ExpressError } from '../utils/ExpressError.js';
import { logger } from '../utils/logger.js';
import { sendError } from '../utils/responseHandler.js';

/** Turns any error into an ExpressError, so internal details never reach the client. */
function toExpressError(err) {
  if (err instanceof ExpressError) return err;
  if (err instanceof multer.MulterError) {
    const { tooLarge, unexpected } = commonMessages.upload;
    const message = err.code === 'LIMIT_FILE_SIZE' ? tooLarge : unexpected;
    return new ExpressError('VALIDATION_ERROR', { fields: { [err.field ?? 'file']: [message] } });
  }
  // Fallback only: services should turn a duplicate into a field error with its shared message.
  if (err instanceof UniqueConstraintError || err instanceof ForeignKeyConstraintError) {
    return new ExpressError('CONFLICT', { cause: err });
  }
  if (err instanceof ConnectionError)
    return new ExpressError('SERVICE_UNAVAILABLE', { cause: err });
  // Errors raised by Express while reading the request (bad JSON, body too large, bad URL).
  if (err?.status === 413) return new ExpressError('PAYLOAD_TOO_LARGE', { cause: err });
  if (err?.status >= 400 && err?.status < 500) {
    return new ExpressError('BAD_REQUEST', { cause: err });
  }
  return new ExpressError('INTERNAL_ERROR', { cause: err });
}

/** The global error handler, last in app.js. Express recognises it by its four parameters. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const error = toExpressError(err);
  if (error.status >= 500) {
    (req.log ?? logger).error({ err: error.cause ?? error }, 'Request failed');
  }
  return sendError(res, error);
}
