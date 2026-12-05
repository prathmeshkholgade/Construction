import { ExpressError } from '../utils/ExpressError.js';

/** Throws 403 EMAIL_NOT_VERIFIED for a user whose email is not verified. */
export function assertVerifiedEmail(user) {
  if (!user.emailVerifiedAt) throw new ExpressError('EMAIL_NOT_VERIFIED');
}

/** After authenticate: lets through only a verified user. */
export function requireVerifiedEmail(req, _res, next) {
  assertVerifiedEmail(req.auth.user);
  next();
}

/** After authenticate: a verified user who completed the profile, else 403 PROFILE_INCOMPLETE. */
export function requireCompleteProfile(req, _res, next) {
  assertVerifiedEmail(req.auth.user);
  if (!req.auth.user.profileCompletedAt) throw new ExpressError('PROFILE_INCOMPLETE');
  next();
}
