import { authMessages } from '../messages/auth.messages.js';
import { commonMessages } from '../messages/common.messages.js';
import { partnerMessages } from '../messages/partner.messages.js';

const define = (code, status, message) => ({ code, status, message });

export const ERROR_CODES = {
  VALIDATION_ERROR: define('VALIDATION_ERROR', 422, commonMessages.invalidInput),
  BAD_REQUEST: define('BAD_REQUEST', 400, 'The request could not be read'),
  UNAUTHORIZED: define('UNAUTHORIZED', 401, 'Please log in to continue'),
  FORBIDDEN: define('FORBIDDEN', 403, 'You do not have permission to do this'),
  // Only from refresh: there was a login, but it is no longer valid.
  SESSION_ENDED: define('SESSION_ENDED', 401, authMessages.sessionEnded),
  // Login and onboarding. The frontend uses these codes to decide where to go.
  INVALID_CREDENTIALS: define('INVALID_CREDENTIALS', 401, 'Email or password is incorrect'),
  ACCOUNT_BLOCKED: define(
    'ACCOUNT_BLOCKED',
    403,
    'Your account is blocked. Please contact your administrator',
  ),
  EMAIL_NOT_VERIFIED: define('EMAIL_NOT_VERIFIED', 403, 'Please verify your email to continue'),
  PROFILE_INCOMPLETE: define('PROFILE_INCOMPLETE', 403, 'Please complete your profile to continue'),
  ORGANIZATION_REQUIRED: define(
    'ORGANIZATION_REQUIRED',
    403,
    'Please create your organization to continue',
  ),
  ORGANIZATION_SUSPENDED: define(
    'ORGANIZATION_SUSPENDED',
    403,
    'Your organization is suspended. Please contact support',
  ),
  EMAIL_ALREADY_VERIFIED: define('EMAIL_ALREADY_VERIFIED', 409, 'Your email is already verified'),
  ORGANIZATION_EXISTS: define('ORGANIZATION_EXISTS', 409, 'You already have an organization'),
  RESET_LINK_INVALID: define(
    'RESET_LINK_INVALID',
    400,
    'This reset link is not valid or has expired. Request a new one',
  ),
  // Project module: Add Member on a partner that is inactive on this project.
  PROJECT_PARTNER_INACTIVE: define(
    'PROJECT_PARTNER_INACTIVE',
    409,
    partnerMessages.inactiveOnProject,
  ),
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
