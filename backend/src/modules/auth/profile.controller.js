import { ExpressError } from '../../utils/ExpressError.js';
import { sendSuccess } from '../../utils/responseHandler.js';
import { sendImage } from '../../utils/uploads.js';
import * as profileService from './profile.service.js';

export async function saveProfile(req, res) {
  sendSuccess(
    res,
    await profileService.saveProfile(req.auth, req.validated.body, req.file?.filename),
  );
}

/** Only the photo of the user who asks: the route has no user ID. */
export async function sendPhoto(req, res) {
  const { photoFile } = req.auth.user;
  if (!photoFile) throw new ExpressError('NOT_FOUND');
  await sendImage(res, photoFile);
}
