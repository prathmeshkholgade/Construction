import { CLOSED_PROJECT_STATUSES } from '@construction/shared';
import { Op } from 'sequelize';
import { Organization, Project } from '../../models/index.js';

/** Newest first: the code number grows with each project (uq_projects_organization_id_code_number). */
export function findPage(organizationId, { offset, limit }) {
  return Project.findAndCountAll({
    where: { organizationId },
    order: [['codeNumber', 'DESC']],
    offset,
    limit,
  });
}

export function countActive(organizationId) {
  return Project.count({
    where: { organizationId, status: { [Op.notIn]: CLOSED_PROJECT_STATUSES } },
  });
}

/** Everyone creating a project in this organization waits here. */
export function lockOrganization(organizationId, transaction) {
  return Organization.findByPk(organizationId, { transaction, lock: transaction.LOCK.UPDATE });
}

/** 0 when the organization has no project yet. */
export async function findLastCodeNumber(organizationId, transaction) {
  return (await Project.max('codeNumber', { where: { organizationId }, transaction })) ?? 0;
}

/** Read back after the insert, so value, dates, defaults and createdAt are the stored ones. */
export async function createProject(project, transaction) {
  const created = await Project.create(project, { transaction });
  return created.reload({ transaction });
}

export function findInOrganization(organizationId, id) {
  return Project.findOne({ where: { id, organizationId } });
}

// Every field Edit Project may write (updateProjectSchema). Listed, so nothing else is written.
const EDITABLE_FIELDS = [
  'name',
  'type',
  'location',
  'value',
  'startDate',
  'expectedCompletionDate',
  'description',
  'clientName',
  'projectManagerName',
  'executionStage',
  'status',
];

/** Null when the project is not in the organization. Read back, so the answer has stored values. */
export async function updateInOrganization(organizationId, id, fields) {
  const project = await Project.findOne({ where: { id, organizationId } });
  if (!project) return null;
  await project.update(fields, { fields: EDITABLE_FIELDS });
  return project.reload();
}
