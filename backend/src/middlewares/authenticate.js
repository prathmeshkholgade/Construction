import * as authRepository from '../modules/auth/auth.repository.js';
import { ExpressError } from '../utils/ExpressError.js';
import { verifyAccessToken } from '../utils/jwt.js';

function readToken(req) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token) throw new ExpressError('UNAUTHORIZED');
  try {
    return verifyAccessToken(token);
  } catch (cause) {
    throw new ExpressError('UNAUTHORIZED', { cause });
  }
}

/**
 * Requires "Authorization: Bearer <access token>" and sets req.auth = { user, tokenExpiresAt }.
 * The user is read on every request, so blocking or deleting one works at once.
 * req.auth.tokenOrganizationId is the token's organization, for authorize, and for keeping it in a
 * new session object after the membership is checked again (presentChangedUser). Services use
 * req.auth.organizationId, which authorize sets after checking the membership.
 */
export async function authenticate(req, _res, next) {
  const { sub, exp, organizationId } = readToken(req);
  const user = await authRepository.findUserById(Number(sub));
  if (user?.status !== 'active') throw new ExpressError('UNAUTHORIZED');
  req.auth = {
    user,
    tokenExpiresAt: new Date(exp * 1000),
    tokenOrganizationId: Number.isInteger(organizationId) ? organizationId : null,
  };
  next();
}
