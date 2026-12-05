import { sendSuccess } from '../../utils/responseHandler.js';
import * as passwordService from './password.service.js';

// The token comes only in the body, so it never shows in addresses or request logs.

export async function forgotPassword(req, res) {
  await passwordService.forgotPassword(req.validated.body);
  sendSuccess(res, null);
}

export async function checkResetLink(req, res) {
  await passwordService.checkResetLink(req.validated.body);
  sendSuccess(res, null);
}

export async function resetPassword(req, res) {
  await passwordService.resetPassword(req.validated.body);
  sendSuccess(res, null);
}
