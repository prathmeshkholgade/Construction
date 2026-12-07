import { Op } from 'sequelize';
import { AssignedPerson, Partner, PartnerContact, ProjectPartner } from '../../models/index.js';

/** Locks a partner of the organization; null when it is not one. */
export function lockPartner(organizationId, partnerId, transaction) {
  return Partner.findOne({
    attributes: ['id'],
    where: { id: partnerId, organizationId },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

/** The partner on this project; with a transaction the row is locked (db.md rule 4, Add Member). */
export function findProjectPartner(organizationId, projectId, partnerId, transaction) {
  return ProjectPartner.findOne({
    attributes: ['id', 'partnerId', 'status'],
    where: { projectId, partnerId, organizationId },
    transaction,
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
  });
}

/** The partner's primary contact id, to mark the primary member. */
export async function findPrimaryContactId(organizationId, partnerId, transaction) {
  const partner = await Partner.findOne({
    attributes: ['primaryContactId'],
    where: { id: partnerId, organizationId },
    transaction,
  });
  return partner?.primaryContactId ?? null;
}

/** The partner's contacts not assigned to this project partner, by full name. */
export async function findUnassignedContacts(projectPartner) {
  const assigned = await AssignedPerson.findAll({
    attributes: ['partnerContactId'],
    where: { projectPartnerId: projectPartner.id },
    raw: true,
  });
  const where = { partnerId: projectPartner.partnerId };
  if (assigned.length > 0) {
    where.id = { [Op.notIn]: assigned.map(({ partnerContactId }) => partnerContactId) };
  }
  return PartnerContact.findAll({
    attributes: ['id', 'fullName', 'email', 'designation'],
    where,
    order: [
      ['fullName', 'ASC'],
      ['id', 'ASC'],
    ],
  });
}

export function findContactOfPartner(partnerId, contactId, transaction) {
  return PartnerContact.findOne({ where: { id: contactId, partnerId }, transaction });
}

export function findAssignment(projectPartnerId, partnerContactId, transaction) {
  return AssignedPerson.findOne({
    attributes: ['id'],
    where: { projectPartnerId, partnerContactId },
    transaction,
  });
}

export function createContact(values, transaction) {
  return PartnerContact.create(values, { transaction });
}

export function createAssignedPerson(values, transaction) {
  return AssignedPerson.create(values, { transaction });
}

/** A member of this project partner with its contact, or null. */
export function findMember(projectPartnerId, memberId, transaction) {
  return AssignedPerson.findOne({
    where: { id: memberId, projectPartnerId },
    include: [{ association: 'contact' }],
    transaction,
  });
}

export function update(instance, values, transaction) {
  return instance.update(values, { transaction });
}
