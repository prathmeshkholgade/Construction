import * as authRepository from '../modules/auth/auth.repository.js';
import { ExpressError } from '../utils/ExpressError.js';
import { verifyAccessToken } from '../utils/jwt.js';

function readUserId(req) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token) throw new ExpressError('UNAUTHORIZED');
  try {
    return Number(verifyAccessToken(token).sub);
  } catch (cause) {
    throw new ExpressError('UNAUTHORIZED', { cause });
  }
}

/**
 * Requires "Authorization: Bearer <access token>" and sets req.auth = { user }.
 * The user is read on every request, so blocking or deleting one works at once.
 */
export async function authenticate(req, _res, next) {
  const user = await authRepository.findUserById(readUserId(req));
  if (user?.status !== 'active') throw new ExpressError('UNAUTHORIZED');
  req.auth = { user };
  next();
}
