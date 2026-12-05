import { formatProjectCode } from '../../utils/publicIds.js';
import * as projectRepository from './project.repository.js';

/** The Project object of the API contract. The creator is stored but not returned. */
export function presentProject(project) {
  return {
    id: project.id,
    code: formatProjectCode(project.codeNumber),
    name: project.name,
    type: project.type,
    location: project.location,
    value: project.value, // DECIMAL comes as text, so it stays exact
    currency: project.currency,
    startDate: project.startDate, // DATEONLY: YYYY-MM-DD, no time zone
    expectedCompletionDate: project.expectedCompletionDate,
    description: project.description,
    status: project.status,
    progressPercent: project.progressPercent,
    createdAt: project.createdAt,
  };
}

/**
 * One page of the organization's projects, newest first. activeCount counts the projects that
 * are not closed, on all pages. The organization comes from authorize, never from the request.
 */
export async function listProjects(organizationId, { page, pageSize }) {
  const [{ rows, count }, activeCount] = await Promise.all([
    projectRepository.findPage(organizationId, { offset: (page - 1) * pageSize, limit: pageSize }),
    projectRepository.countActive(organizationId),
  ]);
  return {
    projects: rows.map(presentProject),
    meta: { page, pageSize, total: count, activeCount },
  };
}
