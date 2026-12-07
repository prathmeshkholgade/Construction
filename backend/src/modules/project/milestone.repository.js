import { Milestone, Project } from '../../models/index.js';

// Every field the milestone form may write (milestoneSchema). The gate number is not one of them.
const EDITABLE_FIELDS = [
  'name',
  'description',
  'plannedDate',
  'status',
  'actualDate',
  'criticalPathGate',
];

export function findProject(organizationId, projectId, transaction) {
  return Project.findOne({
    attributes: ['id'],
    where: { id: projectId, organizationId },
    transaction,
  });
}

/** Everyone adding a milestone to this project waits here (db.md rule 1). */
export function lockProject(organizationId, projectId, transaction) {
  return Project.findOne({
    attributes: ['id', 'lastGateNumber'],
    where: { id: projectId, organizationId },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

/** silent: the counter is not an edit of the project, so updated_at keeps its meaning. */
export function setLastGateNumber(projectId, lastGateNumber, transaction) {
  return Project.update(
    { lastGateNumber },
    { where: { id: projectId }, silent: true, transaction },
  );
}

export async function createMilestone(milestone, transaction) {
  const created = await Milestone.create(milestone, { transaction });
  return created.reload({ transaction });
}

/** idx_milestones_project_id_planned_date_gate_number serves this order. */
export function findAllOfProject(projectId) {
  return Milestone.findAll({
    where: { projectId },
    order: [
      ['plannedDate', 'ASC'],
      ['gateNumber', 'ASC'],
    ],
  });
}

/** Null when the milestone is not in this project, or the project is not in the organization. */
export function findMilestone(organizationId, projectId, milestoneId) {
  return Milestone.findOne({
    where: { id: milestoneId, projectId },
    include: [
      { association: 'project', attributes: [], where: { organizationId }, required: true },
    ],
  });
}

export async function updateMilestone(milestone, fields) {
  await milestone.update(fields, { fields: EDITABLE_FIELDS });
  return milestone.reload();
}

export function deleteMilestone(milestone) {
  return milestone.destroy();
}
