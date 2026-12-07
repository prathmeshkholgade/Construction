import { sendSuccess } from '../../utils/responseHandler.js';
import * as memberService from './member.service.js';

export async function listAvailableContacts(req, res) {
  const { projectId, partnerId } = req.validated.params;
  sendSuccess(
    res,
    await memberService.listAvailableContacts(req.auth.organizationId, projectId, partnerId),
  );
}

export async function addMember(req, res) {
  const { projectId, partnerId } = req.validated.params;
  sendSuccess(
    res,
    await memberService.addMember(
      req.auth.organizationId,
      projectId,
      partnerId,
      req.validated.body,
    ),
    { status: 201 },
  );
}

export async function updateMember(req, res) {
  sendSuccess(
    res,
    await memberService.updateMember(
      req.auth.organizationId,
      req.validated.params,
      req.validated.body,
    ),
  );
}

export async function setMemberStatus(req, res) {
  sendSuccess(
    res,
    await memberService.setMemberStatus(
      req.auth.organizationId,
      req.validated.params,
      req.validated.body,
    ),
  );
}
