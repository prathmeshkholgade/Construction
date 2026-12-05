import { fn, col } from 'sequelize';
import {
  AssignedPerson,
  Partner,
  PartnerContact,
  Project,
  ProjectPartner,
} from '../../models/index.js';

export { lockOrganization } from './project.repository.js';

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

/** The highest partner code of the organization, 0 when it has none. Call after lockOrganization. */
export async function findLastPartnerCodeNumber(organizationId, transaction) {
  return (await Partner.max('codeNumber', { where: { organizationId }, transaction })) ?? 0;
}

/**
 * The partner of the organization with this name. The column collation (utf8mb4_unicode_ci)
 * ignores case and accents, like uq_partners_organization_id_name.
 */
export function findPartnerByName(organizationId, name, transaction) {
  return Partner.findOne({ attributes: ['id'], where: { organizationId, name }, transaction });
}

export function createPartner(values, transaction) {
  return Partner.create(values, { transaction });
}

export function createContact(values, transaction) {
  return PartnerContact.create(values, { transaction });
}

/** The only writes of the primary pointer: on creation and when switching (db.md rule 2). */
export function setPrimaryContact(partner, contactId, transaction) {
  return partner.update({ primaryContactId: contactId }, { transaction });
}

export function createProjectPartner(values, transaction) {
  return ProjectPartner.create(values, { transaction });
}

export function createAssignedPerson(values, transaction) {
  return AssignedPerson.create(values, { transaction });
}
