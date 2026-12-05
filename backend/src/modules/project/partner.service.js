import { partnerMessages } from '@construction/shared';
import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { toDuplicateFieldError } from './duplicates.js';
import { presentPartnerDetail, presentPartnerRow } from './partner.presenters.js';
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

/** 422 on `name`, with the existing partner's id so the form can offer to choose it. */
function nameTaken(existingPartnerId) {
  return new ExpressError('VALIDATION_ERROR', {
    fields: { name: [partnerMessages.name.taken] },
    details: { existingPartnerId },
  });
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
        const organization = await partnerRepository.lockOrganization(organizationId, transaction);
        if (organization?.status !== 'active') throw new ExpressError('ORGANIZATION_SUSPENDED');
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
    throw toDuplicateFieldError(error);
  }
}
