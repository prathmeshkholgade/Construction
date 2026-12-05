import { sendSuccess } from '../../utils/responseHandler.js';
import * as emailService from './email.service.js';

export async function changeEmail(req, res) {
  sendSuccess(res, await emailService.changeEmail(req.auth, req.validated.body.email));
}
