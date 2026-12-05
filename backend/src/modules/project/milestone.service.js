import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { formatGateCode } from '../../utils/publicIds.js';
import * as milestoneRepository from './milestone.repository.js';

/** The Milestone object of the API contract. Dates are YYYY-MM-DD text. */
export function presentMilestone(milestone) {
  return {
    id: milestone.id,
    gateCode: formatGateCode(milestone.gateNumber),
    name: milestone.name,
    description: milestone.description,
    plannedDate: milestone.plannedDate,
    status: milestone.status,
    actualDate: milestone.actualDate,
    criticalPathGate: milestone.criticalPathGate,
  };
}

async function requireProject(organizationId, projectId, transaction) {
  const project = await milestoneRepository.findProject(organizationId, projectId, transaction);
  if (!project) throw new ExpressError('NOT_FOUND');
  return project;
}

/** By planned date, then gate code. A project of another organization is a 404. */
export async function listMilestones(organizationId, projectId) {
  await requireProject(organizationId, projectId);
  const milestones = await milestoneRepository.findAllOfProject(projectId);
  return { milestones: milestones.map(presentMilestone), meta: { total: milestones.length } };
}

/**
 * Gives the next gate number from projects.last_gate_number (db.md rule 1): the project row is
 * locked, so milestones added at the same moment wait and get 1, 2, 3. A deleted gate's number is
 * never given again, because the counter only grows. A failed insert rolls the counter back.
 */
export async function createMilestone(organizationId, projectId, fields) {
  return inTransaction(async (transaction) => {
    const project = await milestoneRepository.lockProject(organizationId, projectId, transaction);
    if (!project) throw new ExpressError('NOT_FOUND');
    const gateNumber = project.lastGateNumber + 1;
    await milestoneRepository.setLastGateNumber(projectId, gateNumber, transaction);
    const milestone = await milestoneRepository.createMilestone(
      { ...fields, projectId, gateNumber },
      transaction,
    );
    return presentMilestone(milestone);
  });
}

async function requireMilestone(organizationId, projectId, milestoneId) {
  const milestone = await milestoneRepository.findMilestone(organizationId, projectId, milestoneId);
  if (!milestone) throw new ExpressError('NOT_FOUND');
  return milestone;
}

/** Every field of the form; the gate code never changes. */
export async function updateMilestone(organizationId, projectId, milestoneId, fields) {
  const milestone = await requireMilestone(organizationId, projectId, milestoneId);
  return presentMilestone(await milestoneRepository.updateMilestone(milestone, fields));
}

/** The only delete of the module (DEC-015). The confirmation is the frontend's. */
export async function deleteMilestone(organizationId, projectId, milestoneId) {
  const milestone = await requireMilestone(organizationId, projectId, milestoneId);
  await milestoneRepository.deleteMilestone(milestone);
}
