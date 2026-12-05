import { REFRESH_COOKIE, refreshCookieOptions } from '../../utils/cookies.js';
import { ExpressError } from '../../utils/ExpressError.js';
import { sendSuccess } from '../../utils/responseHandler.js';
import * as authService from './auth.service.js';

const setCookie = (res, { token, expiresAt }) =>
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions(expiresAt));
const clearCookie = (res) => res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());

export async function signUp(req, res) {
  const { session, cookie } = await authService.signUp(req.validated.body);
  setCookie(res, cookie);
  sendSuccess(res, session, { status: 201 });
}

export async function login(req, res) {
  const { session, cookie } = await authService.login(req.validated.body);
  setCookie(res, cookie);
  sendSuccess(res, session);
}

export async function refresh(req, res) {
  const token = req.cookies[REFRESH_COOKIE];
  const result = await authService.refresh(token);
  if (!result) {
    clearCookie(res);
    throw new ExpressError(token ? 'SESSION_ENDED' : 'UNAUTHORIZED');
  }
  if (result.cookie) setCookie(res, result.cookie);
  sendSuccess(res, result.session);
}

export async function logout(req, res) {
  await authService.logout(req.cookies[REFRESH_COOKIE]);
  clearCookie(res);
  sendSuccess(res, null);
}

export async function logoutAll(req, res) {
  await authService.logoutAll(req.auth.user.id);
  clearCookie(res);
  sendSuccess(res, null);
}

export async function verifyEmail(req, res) {
  sendSuccess(res, await authService.verifyEmail(req.auth, req.validated.body.code));
}

export async function resendCode(req, res) {
  sendSuccess(res, await authService.resendCode(req.auth.user.id));
}
