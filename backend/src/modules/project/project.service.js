import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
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
    // Project module (DEC-016). The gate counter is not returned.
    clientName: project.clientName,
    projectManagerName: project.projectManagerName,
    executionStage: project.executionStage,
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

/**
 * Saves a project with the next code of the organization (db.md, "Project code"): the
 * organization row is locked first, so projects created at the same moment wait and get
 * 1, 2, 3 without a gap. A duplicate code repeats the whole transaction. Status Planning, 0% and
 * INR come from the table defaults.
 */
export async function createProject({ organizationId, user }, fields) {
  return inTransaction(
    async (transaction) => {
      const organization = await projectRepository.lockOrganization(organizationId, transaction);
      // authorize checked it a moment ago; it can only be gone if it was suspended meanwhile.
      if (organization?.status !== 'active') throw new ExpressError('ORGANIZATION_SUSPENDED');
      const last = await projectRepository.findLastCodeNumber(organizationId, transaction);
      const project = await projectRepository.createProject(
        {
          ...fields,
          description: fields.description || null,
          organizationId,
          createdByUserId: user.id,
          codeNumber: last + 1,
        },
        transaction,
      );
      return presentProject(project);
    },
    { retryDuplicates: true },
  );
}

/** A project of another organization is a 404, the same as one that does not exist. */
export async function getProject(organizationId, id) {
  const project = await projectRepository.findInOrganization(organizationId, id);
  if (!project) throw new ExpressError('NOT_FOUND');
  return presentProject(project);
}

/**
 * Edit Project. Writes only the fields of the form: never the code, currency, progress, creator
 * or gate counter. Completed and Cancelled projects can still be edited.
 */
export async function updateProject(organizationId, id, fields) {
  const project = await projectRepository.updateInOrganization(organizationId, id, {
    ...fields,
    description: fields.description || null,
  });
  if (!project) throw new ExpressError('NOT_FOUND');
  return presentProject(project);
}
