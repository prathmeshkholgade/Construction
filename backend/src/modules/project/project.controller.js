import { sendSuccess } from '../../utils/responseHandler.js';
import * as projectService from './project.service.js';

export async function listProjects(req, res) {
  const { projects, meta } = await projectService.listProjects(
    req.auth.organizationId,
    req.validated.query,
  );
  sendSuccess(res, projects, { meta });
}

/** The organization and the creator come from the token, never from the body (DEC-010). */
export async function createProject(req, res) {
  const project = await projectService.createProject(req.auth, req.validated.body);
  sendSuccess(res, project, { status: 201 });
}

export async function getProject(req, res) {
  sendSuccess(
    res,
    await projectService.getProject(req.auth.organizationId, req.validated.params.id),
  );
}

/** Edit Project. Only the fields of updateProjectSchema reach the service. */
export async function updateProject(req, res) {
  sendSuccess(
    res,
    await projectService.updateProject(
      req.auth.organizationId,
      req.validated.params.id,
      req.validated.body,
    ),
  );
}
