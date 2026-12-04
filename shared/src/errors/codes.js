import { commonMessages } from '../messages/common.messages.js';

const define = (code, status, message) => ({ code, status, message });

export const ERROR_CODES = {
  VALIDATION_ERROR: define('VALIDATION_ERROR', 422, commonMessages.invalidInput),
  BAD_REQUEST: define('BAD_REQUEST', 400, 'The request could not be read'),
  UNAUTHORIZED: define('UNAUTHORIZED', 401, 'Please log in to continue'),
  FORBIDDEN: define('FORBIDDEN', 403, 'You do not have permission to do this'),
  NOT_FOUND: define('NOT_FOUND', 404, 'The requested resource was not found'),
  CONFLICT: define('CONFLICT', 409, 'This conflicts with existing data'),
  PAYLOAD_TOO_LARGE: define('PAYLOAD_TOO_LARGE', 413, 'The request is too large'),
  TOO_MANY_REQUESTS: define('TOO_MANY_REQUESTS', 429, 'Too many requests. Please try again later'),
  INTERNAL_ERROR: define('INTERNAL_ERROR', 500, 'Something went wrong. Please try again'),
  SERVICE_UNAVAILABLE: define(
    'SERVICE_UNAVAILABLE',
    503,
    'The service is temporarily unavailable. Please try again later',
  ),
};
