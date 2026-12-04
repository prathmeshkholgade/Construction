import { REFRESH_COOKIE, refreshCookieOptions } from '../../utils/cookies.js';
import { sendSuccess } from '../../utils/responseHandler.js';
import * as authService from './auth.service.js';

export async function login(req, res) {
  const { session, cookie } = await authService.login(req.validated.body);
  res.cookie(REFRESH_COOKIE, cookie.token, refreshCookieOptions(cookie.expiresAt));
  sendSuccess(res, session);
}

export async function logout(req, res) {
  await authService.logout(req.cookies[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
  sendSuccess(res, null);
}
