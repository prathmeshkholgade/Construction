import { sendSuccess } from '../../utils/responseHandler.js';
import * as milestoneService from './milestone.service.js';

export async function listMilestones(req, res) {
  const { milestones, meta } = await milestoneService.listMilestones(
    req.auth.organizationId,
    req.validated.params.projectId,
  );
  sendSuccess(res, milestones, { meta });
}

export async function createMilestone(req, res) {
  const { organizationId } = req.auth;
  const { projectId } = req.validated.params;
  sendSuccess(
    res,
    await milestoneService.createMilestone(organizationId, projectId, req.validated.body),
    { status: 201 },
  );
}

export async function updateMilestone(req, res) {
  const { projectId, milestoneId } = req.validated.params;
  sendSuccess(
    res,
    await milestoneService.updateMilestone(
      req.auth.organizationId,
      projectId,
      milestoneId,
      req.validated.body,
    ),
  );
}

export async function deleteMilestone(req, res) {
  const { projectId, milestoneId } = req.validated.params;
  await milestoneService.deleteMilestone(req.auth.organizationId, projectId, milestoneId);
  sendSuccess(res, null);
}
