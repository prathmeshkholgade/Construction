import { commonMessages } from '@construction/shared';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err instanceof multer.MulterError) {
    const { tooLarge, unexpected } = commonMessages.upload;
    const message = err.code === 'LIMIT_FILE_SIZE' ? tooLarge : unexpected;
    return new AppError('VALIDATION_ERROR', { fields: { [err.field ?? 'file']: [message] } });
  }
  // Errors raised by Express while reading the request (bad JSON, body too large, bad URL).
  if (err?.status === 413) return new AppError('PAYLOAD_TOO_LARGE', { cause: err });
  if (err?.status >= 400 && err?.status < 500) return new AppError('BAD_REQUEST', { cause: err });
  return new AppError('INTERNAL_ERROR', { cause: err });
}

// Express recognises an error handler by its four parameters.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const { status, code, message, fields, cause } = toAppError(err);
  if (status >= 500) (req.log ?? logger).error({ err: cause ?? err }, 'Request failed');
  return res.status(status).json({
    success: false,
    error: { code, message, ...(fields && { fields }) },
  });
}
