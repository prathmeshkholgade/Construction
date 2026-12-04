import { ExpressError } from '../utils/ExpressError.js';
import { verifyAccessToken } from '../utils/jwt.js';

/** Requires "Authorization: Bearer <access token>" and sets req.user = { id, roles }. */
export function authenticate(req, _res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token) throw new ExpressError('UNAUTHORIZED');
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: Number(payload.sub), roles: payload.roles ?? [] };
  } catch (cause) {
    throw new ExpressError('UNAUTHORIZED', { cause });
  }
  next();
}

/** Use after authenticate. The user needs at least one of the roles. */
export function authorize(...roles) {
  if (roles.length === 0) throw new TypeError('authorize() needs at least one role');
  return (req, _res, next) => {
    if (!req.user) throw new ExpressError('UNAUTHORIZED');
    if (!req.user.roles.some((role) => roles.includes(role))) throw new ExpressError('FORBIDDEN');
    next();
  };
}
