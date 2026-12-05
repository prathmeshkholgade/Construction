import { sendSuccess } from '../../utils/responseHandler.js';
import * as partnerService from './partner.service.js';

export async function listPartners(req, res) {
  const { partners, meta } = await partnerService.listPartners(
    req.auth.organizationId,
    req.validated.params.projectId,
  );
  sendSuccess(res, partners, { meta });
}

export async function getPartner(req, res) {
  const { projectId, partnerId } = req.validated.params;
  sendSuccess(res, await partnerService.getPartner(req.auth.organizationId, projectId, partnerId));
}

export async function createPartner(req, res) {
  const { organizationId, user } = req.auth;
  sendSuccess(
    res,
    await partnerService.createPartner(
      { organizationId, user },
      req.validated.params.projectId,
      req.validated.body,
    ),
    { status: 201 },
  );
}

export async function listAvailablePartners(req, res) {
  const { partners, meta } = await partnerService.listAvailablePartners(
    req.auth.organizationId,
    req.validated.params.projectId,
    req.validated.query,
  );
  sendSuccess(res, partners, { meta });
}

export async function addPartnerToProject(req, res) {
  sendSuccess(
    res,
    await partnerService.addPartnerToProject(
      req.auth.organizationId,
      req.validated.params.projectId,
      req.validated.body,
    ),
    { status: 201 },
  );
}

export async function updatePartner(req, res) {
  const { projectId, partnerId } = req.validated.params;
  sendSuccess(
    res,
    await partnerService.updatePartner(
      req.auth.organizationId,
      projectId,
      partnerId,
      req.validated.body,
    ),
  );
}

export async function setPartnerStatus(req, res) {
  const { projectId, partnerId } = req.validated.params;
  sendSuccess(
    res,
    await partnerService.setPartnerStatus(
      req.auth.organizationId,
      projectId,
      partnerId,
      req.validated.body,
    ),
  );
}
