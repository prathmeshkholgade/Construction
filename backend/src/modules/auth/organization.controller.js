import { ExpressError } from '../../utils/ExpressError.js';
import { sendSuccess } from '../../utils/responseHandler.js';
import { sendImage } from '../../utils/uploads.js';
import * as organizationService from './organization.service.js';

export async function createOrganization(req, res) {
  const result = await organizationService.createOrganization(
    req.auth,
    req.validated.body,
    req.file?.filename,
  );
  sendSuccess(res, result, { status: 201 });
}

/** The active organization, after authorize checked the membership and the status. */
export async function getCurrentOrganization(req, res) {
  sendSuccess(
    res,
    await organizationService.getCurrentOrganization(req.auth.user.id, req.auth.organizationId),
  );
}

/** Only the logo of the active organization, after authorize checked the membership. */
export async function sendLogo(req, res) {
  const logoFile = await organizationService.findLogoFile(req.auth.organizationId);
  if (!logoFile) throw new ExpressError('NOT_FOUND');
  await sendImage(res, logoFile);
}
