import { sendSuccess } from '../../utils/responseHandler.js';
import * as projectService from './project.service.js';

export async function listProjects(req, res) {
  const { projects, meta } = await projectService.listProjects(
    req.auth.organizationId,
    req.validated.query,
  );
  sendSuccess(res, projects, { meta });
}
