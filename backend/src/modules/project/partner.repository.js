import { fn, col } from 'sequelize';
import { AssignedPerson, Project, ProjectPartner } from '../../models/index.js';

const primaryContact = { association: 'primaryContact' };

export function findProject(organizationId, projectId, transaction) {
  return Project.findOne({
    attributes: ['id', 'organizationId'],
    where: { id: projectId, organizationId },
    transaction,
  });
}

/** In the order added (idx_project_partners_project_id_organization_id ends with the id). */
export function findProjectPartners(organizationId, projectId) {
  return ProjectPartner.findAll({
    where: { projectId, organizationId },
    include: [{ association: 'partner', include: [primaryContact] }],
    order: [['id', 'ASC']],
  });
}

/** { projectPartnerId: count } of active assigned people, in one grouped query. */
export async function countActiveMembers(projectPartnerIds) {
  if (projectPartnerIds.length === 0) return {};
  const rows = await AssignedPerson.findAll({
    attributes: ['projectPartnerId', [fn('COUNT', col('id')), 'count']],
    where: { projectPartnerId: projectPartnerIds, status: 'active' },
    group: ['projectPartnerId'],
    raw: true,
  });
  return Object.fromEntries(rows.map((row) => [row.projectPartnerId, Number(row.count)]));
}

/**
 * One partner on one project with its primary contact and every assigned person with its contact.
 * Null when the partner is not on this project or the project is not in the organization.
 */
export function findProjectPartnerDetail(organizationId, projectId, partnerId, transaction) {
  return ProjectPartner.findOne({
    where: { projectId, partnerId, organizationId },
    include: [
      { association: 'partner', include: [primaryContact] },
      { association: 'assignedPeople', include: [{ association: 'contact' }] },
    ],
    transaction,
  });
}
