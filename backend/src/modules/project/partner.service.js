import { LIMITS, partnerMessages } from '@construction/shared';
import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { duplicateKeyName, toDuplicateFieldError } from './duplicates.js';
import {
  presentAvailablePartner,
  presentPartnerDetail,
  presentPartnerRow,
} from './partner.presenters.js';
import * as partnerRepository from './partner.repository.js';

export async function requireProject(organizationId, projectId, transaction) {
  const project = await partnerRepository.findProject(organizationId, projectId, transaction);
  if (!project) throw new ExpressError('NOT_FOUND');
  return project;
}

/** The Organizations table: partners in the order added, with their active headcount. */
export async function listPartners(organizationId, projectId) {
  await requireProject(organizationId, projectId);
  const projectPartners = await partnerRepository.findProjectPartners(organizationId, projectId);
  const counts = await partnerRepository.countActiveMembers(projectPartners.map(({ id }) => id));
  return {
    partners: projectPartners.map((pp) => presentPartnerRow(pp, counts[pp.id] ?? 0)),
    meta: {
      total: projectPartners.length,
      activeCount: projectPartners.filter(({ status }) => status === 'active').length,
    },
  };
}

/** Organization Detail. A partner that is not on this project is a 404. */
export async function getPartner(organizationId, projectId, partnerId, transaction) {
  const projectPartner = await partnerRepository.findProjectPartnerDetail(
    organizationId,
    projectId,
    partnerId,
    transaction,
  );
  if (!projectPartner) throw new ExpressError('NOT_FOUND');
  return presentPartnerDetail(projectPartner);
}

/**
 * Partner writes lock the organization row first (then the partner, then the project partner), so
 * names and codes are decided one at a time, and refuse an organization suspended meanwhile:
 * authorize checked it a moment before, outside the transaction.
 */
async function lockActiveOrganization(organizationId, transaction) {
  const organization = await partnerRepository.lockOrganization(organizationId, transaction);
  if (organization?.status !== 'active') throw new ExpressError('ORGANIZATION_SUSPENDED');
}

/**
 * 422 on `name`, with the existing partner's id so the form can offer to choose it. Without an id
 * (the other partner was renamed or rolled back in the meantime) there are no details: the
 * contract never sends a null id.
 */
function nameTaken(existingPartnerId) {
  return new ExpressError('VALIDATION_ERROR', {
    fields: { name: [partnerMessages.name.taken] },
    details: existingPartnerId ? { existingPartnerId } : undefined,
  });
}

/**
 * A duplicate on the partner name, caught after the transaction, becomes the contract's 422 with
 * the existing partner's id; any other error is returned unchanged.
 */
async function withExistingPartner(error, organizationId, name) {
  if (duplicateKeyName(error) !== 'uq_partners_organization_id_name') return error;
  const sameName = await partnerRepository.findPartnerByName(organizationId, name);
  return nameTaken(sameName?.id);
}

/** Saves the primary contact's assignment on the project, active, with its optional role. */
function assignPrimary(projectPartner, contactId, projectRole, transaction) {
  return partnerRepository.createAssignedPerson(
    {
      projectPartnerId: projectPartner.id,
      partnerId: projectPartner.partnerId,
      partnerContactId: contactId,
      projectRole: projectRole || null,
    },
    transaction,
  );
}

/**
 * Add Organization (db.md rule 4): the partner with the organization's next code, its primary
 * contact, its place on this project and the primary's assignment, all or nothing. The
 * organization row is locked first, so codes have no gap and a name is checked while no one else
 * can add a partner here. The organization and creator come from the token.
 */
export async function createPartner({ organizationId, user }, projectId, fields) {
  const { partnerRole, primaryContact, ...partnerFields } = fields;
  const { projectRole, ...contactFields } = primaryContact;
  try {
    return await inTransaction(
      async (transaction) => {
        await requireProject(organizationId, projectId, transaction);
        await lockActiveOrganization(organizationId, transaction);
        const existing = await partnerRepository.findPartnerByName(
          organizationId,
          partnerFields.name,
          transaction,
        );
        if (existing) throw nameTaken(existing.id);

        const last = await partnerRepository.findLastPartnerCodeNumber(organizationId, transaction);
        const partner = await partnerRepository.createPartner(
          {
            ...partnerFields,
            registeredAddress: partnerFields.registeredAddress || null,
            organizationId,
            createdByUserId: user.id,
            codeNumber: last + 1,
          },
          transaction,
        );
        const contact = await partnerRepository.createContact(
          {
            ...contactFields,
            designation: contactFields.designation || null,
            partnerId: partner.id,
          },
          transaction,
        );
        await partnerRepository.setPrimaryContact(partner, contact.id, transaction);
        const projectPartner = await partnerRepository.createProjectPartner(
          { organizationId, projectId, partnerId: partner.id, partnerRole },
          transaction,
        );
        await assignPrimary(projectPartner, contact.id, projectRole, transaction);
        return getPartner(organizationId, projectId, partner.id, transaction);
      },
      { retryDuplicates: true },
    );
  } catch (error) {
    // After three duplicate keys in a row; the name check inside the lock normally answers first.
    throw toDuplicateFieldError(
      await withExistingPartner(error, organizationId, partnerFields.name),
    );
  }
}

/** The picker: at most 50 partners not on this project; meta.total counts every match. */
export async function listAvailablePartners(organizationId, projectId, { search }) {
  await requireProject(organizationId, projectId);
  const { rows, count } = await partnerRepository.findAvailablePartners(
    organizationId,
    projectId,
    search,
    LIMITS.availablePartners.max,
  );
  return { partners: rows.map(presentAvailablePartner), meta: { total: count } };
}

const partnerIdError = (message) =>
  new ExpressError('VALIDATION_ERROR', { fields: { partnerId: [message] } });

/**
 * Choose an organization (db.md rule 4): an existing partner of the organization joins this
 * project, active, and its current primary contact is assigned. The partner row is locked, so two
 * requests for the same partner wait for each other and the second sees the first.
 */
export async function addPartnerToProject(organizationId, projectId, fields) {
  const { partnerId, partnerRole, projectRole } = fields;
  try {
    return await inTransaction(async (transaction) => {
      await requireProject(organizationId, projectId, transaction);
      await lockActiveOrganization(organizationId, transaction);
      const partner = await partnerRepository.lockPartner(organizationId, partnerId, transaction);
      if (!partner) throw partnerIdError(partnerMessages.partnerId.invalid);
      const existing = await partnerRepository.findProjectPartner(
        organizationId,
        projectId,
        partnerId,
        transaction,
      );
      if (existing) throw partnerIdError(partnerMessages.partnerId.alreadyOnProject);
      const projectPartner = await partnerRepository.createProjectPartner(
        { organizationId, projectId, partnerId, partnerRole },
        transaction,
      );
      await assignPrimary(projectPartner, partner.primaryContactId, projectRole, transaction);
      return getPartner(organizationId, projectId, partnerId, transaction);
    });
  } catch (error) {
    throw toDuplicateFieldError(error); // the unique key is the safety net
  }
}

/** The project partner of a partner on this project, its partner row locked; 404 otherwise. */
async function lockPartnerOnProject(organizationId, projectId, partnerId, transaction) {
  await requireProject(organizationId, projectId, transaction);
  // The name is checked under the same lock as Add Organization (db.md rule 4).
  await lockActiveOrganization(organizationId, transaction);
  const partner = await partnerRepository.lockPartner(organizationId, partnerId, transaction);
  const projectPartner =
    partner &&
    (await partnerRepository.findProjectPartner(organizationId, projectId, partnerId, transaction));
  if (!projectPartner) throw new ExpressError('NOT_FOUND');
  return { partner, projectPartner };
}

/**
 * Edit Organization: the partner (on every project), its role on this project, the chosen primary
 * contact and that contact's details. Switching the primary changes no assignment (db.md rule 2).
 */
export async function updatePartner(organizationId, projectId, partnerId, fields) {
  const { partnerRole, primaryContactId, primaryContact, ...partnerFields } = fields;
  try {
    return await inTransaction(async (transaction) => {
      const { partner, projectPartner } = await lockPartnerOnProject(
        organizationId,
        projectId,
        partnerId,
        transaction,
      );
      const sameName = await partnerRepository.findPartnerByName(
        organizationId,
        partnerFields.name,
        transaction,
      );
      if (sameName && sameName.id !== partnerId) throw nameTaken(sameName.id);
      const contact = await partnerRepository.findContactOfPartner(
        partnerId,
        primaryContactId,
        transaction,
      );
      if (!contact) {
        throw new ExpressError('VALIDATION_ERROR', {
          fields: { primaryContactId: [partnerMessages.primaryContactId.invalid] },
        });
      }
      await partnerRepository.updatePartner(
        partner,
        {
          ...partnerFields,
          registeredAddress: partnerFields.registeredAddress || null,
          primaryContactId,
        },
        transaction,
      );
      await partnerRepository.updateContact(
        contact,
        { ...primaryContact, designation: primaryContact.designation || null },
        transaction,
      );
      await partnerRepository.updateProjectPartner(
        projectPartner.id,
        organizationId,
        { partnerRole },
        transaction,
      );
      return getPartner(organizationId, projectId, partnerId, transaction);
    });
  } catch (error) {
    // A name saved by someone else between the check and the update: find whose it is.
    const nameError = await withExistingPartner(error, organizationId, partnerFields.name);
    if (nameError !== error) throw nameError;
    throw toDuplicateFieldError(error, {
      fields: { uq_partner_contacts_partner_id_email: 'primaryContact.email' },
    });
  }
}

/**
 * Deactivate or activate a partner on this project only. Its other projects and its members keep
 * their status. The same status again changes nothing.
 */
export async function setPartnerStatus(organizationId, projectId, partnerId, { status }) {
  await requireProject(organizationId, projectId);
  const projectPartner = await partnerRepository.findProjectPartner(
    organizationId,
    projectId,
    partnerId,
  );
  if (!projectPartner) throw new ExpressError('NOT_FOUND');
  if (projectPartner.status !== status) {
    await partnerRepository.updateProjectPartner(projectPartner.id, organizationId, { status });
  }
  const row = await partnerRepository.findProjectPartnerRow(organizationId, projectId, partnerId);
  const counts = await partnerRepository.countActiveMembers([row.id]);
  return presentPartnerRow(row, counts[row.id] ?? 0);
}
