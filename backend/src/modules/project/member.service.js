import { partnerContactMessages } from '@construction/shared';
import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { toDuplicateFieldError } from './duplicates.js';
import { presentMember } from './partner.presenters.js';
import { requireProject } from './partner.service.js';
import * as memberRepository from './member.repository.js';

/** Contact: an option of the Add Member picker. */
const presentContact = ({ id, fullName, email, designation }) => ({
  id,
  fullName,
  email,
  designation,
});

const contactIdError = (message) =>
  new ExpressError('VALIDATION_ERROR', { fields: { contactId: [message] } });

/**
 * The project partner, 404 when the project or the partner is not ours or not on the project.
 * In a transaction the partner row is locked first, then the project partner row: the same order
 * as Edit Organization and Choose an organization, so they wait for each other instead of
 * deadlocking (a contact insert or update checks its key to the partner row).
 */
async function requireProjectPartner(organizationId, projectId, partnerId, transaction) {
  await requireProject(organizationId, projectId, transaction);
  if (
    transaction &&
    !(await memberRepository.lockPartner(organizationId, partnerId, transaction))
  ) {
    throw new ExpressError('NOT_FOUND');
  }
  const projectPartner = await memberRepository.findProjectPartner(
    organizationId,
    projectId,
    partnerId,
    transaction,
  );
  if (!projectPartner) throw new ExpressError('NOT_FOUND');
  return projectPartner;
}

async function present(organizationId, member, transaction) {
  const primaryContactId = await memberRepository.findPrimaryContactId(
    organizationId,
    member.partnerId,
    transaction,
  );
  return presentMember(member, primaryContactId);
}

/** The partner's contacts that are not assigned on this project yet. */
export async function listAvailableContacts(organizationId, projectId, partnerId) {
  const projectPartner = await requireProjectPartner(organizationId, projectId, partnerId);
  const contacts = await memberRepository.findUnassignedContacts(projectPartner);
  return contacts.map(presentContact);
}

/**
 * Add Member (db.md rule 4): an existing contact of the partner, or a new one, with a project
 * role. The project partner row is locked, so it cannot be deactivated meanwhile and two requests
 * for one contact wait for each other. Nobody new while the partner is inactive here.
 */
export async function addMember(organizationId, projectId, partnerId, fields) {
  const { contactId, contact: newContact, projectRole } = fields;
  try {
    return await inTransaction(async (transaction) => {
      const projectPartner = await requireProjectPartner(
        organizationId,
        projectId,
        partnerId,
        transaction,
      );
      if (projectPartner.status !== 'active') throw new ExpressError('PROJECT_PARTNER_INACTIVE');

      let contact;
      if (contactId) {
        contact = await memberRepository.findContactOfPartner(partnerId, contactId, transaction);
        if (!contact) throw contactIdError(partnerContactMessages.contactId.invalid);
        if (await memberRepository.findAssignment(projectPartner.id, contactId, transaction)) {
          throw contactIdError(partnerContactMessages.contactId.alreadyAssigned);
        }
      } else {
        contact = await memberRepository.createContact(
          { ...newContact, designation: newContact.designation || null, partnerId },
          transaction,
        );
      }
      const member = await memberRepository.createAssignedPerson(
        {
          projectPartnerId: projectPartner.id,
          partnerId,
          partnerContactId: contact.id,
          projectRole,
        },
        transaction,
      );
      member.contact = contact;
      return present(organizationId, member, transaction);
    });
  } catch (error) {
    throw toDuplicateFieldError(error); // contact.email, or contactId in a race
  }
}

/** The member of this partner on this project, or a 404. */
async function requireMember(organizationId, projectId, partnerId, memberId, transaction) {
  const projectPartner = await requireProjectPartner(
    organizationId,
    projectId,
    partnerId,
    transaction,
  );
  const member = await memberRepository.findMember(projectPartner.id, memberId, transaction);
  if (!member) throw new ExpressError('NOT_FOUND');
  return member;
}

/**
 * Edit Member: the contact's details (on every project of the partner) and the role here. Works
 * while the partner is inactive on the project.
 */
export async function updateMember(organizationId, { projectId, partnerId, memberId }, fields) {
  const { contact: details, projectRole } = fields;
  try {
    return await inTransaction(async (transaction) => {
      const member = await requireMember(
        organizationId,
        projectId,
        partnerId,
        memberId,
        transaction,
      );
      await memberRepository.update(
        member.contact,
        { ...details, designation: details.designation || null },
        transaction,
      );
      await memberRepository.update(member, { projectRole }, transaction);
      return present(organizationId, member, transaction);
    });
  } catch (error) {
    throw toDuplicateFieldError(error);
  }
}

/** Deactivate or activate a member on this project; the same status again changes nothing. */
export async function setMemberStatus(
  organizationId,
  { projectId, partnerId, memberId },
  { status },
) {
  const member = await requireMember(organizationId, projectId, partnerId, memberId);
  if (member.status !== status) await memberRepository.update(member, { status });
  return present(organizationId, member);
}
