import { env } from '../config/env.js';

export const REFRESH_COOKIE = 'refresh_token';

/** Pass expiresAt when setting the cookie; leave it out for res.clearCookie. */
export function refreshCookieOptions(expiresAt) {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'strict',
    path: '/api/auth',
    ...(expiresAt && { expires: expiresAt }),
  };
}
