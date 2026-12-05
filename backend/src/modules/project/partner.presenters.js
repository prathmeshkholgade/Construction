import { formatPartnerCode } from '../../utils/publicIds.js';

// The partner objects of the API contract (docs/modules/project/README.md, "Objects").

/** Partner row: one partner on one project, for the Organizations table. */
export function presentPartnerRow(projectPartner, activeMemberCount) {
  const { partner } = projectPartner;
  const contact = partner.primaryContact;
  return {
    partnerId: partner.id,
    code: formatPartnerCode(partner.codeNumber),
    name: partner.name,
    type: partner.type,
    partnerRole: projectPartner.partnerRole,
    status: projectPartner.status,
    primaryContact: { id: contact.id, fullName: contact.fullName, email: contact.email },
    activeMemberCount,
  };
}

/** Member: an assigned person with the details of its contact. */
export function presentMember(person, primaryContactId) {
  const { contact } = person;
  return {
    id: person.id,
    contactId: contact.id,
    fullName: contact.fullName,
    email: contact.email,
    phoneCountry: contact.phoneCountry,
    phoneNumber: contact.phoneNumber,
    designation: contact.designation,
    projectRole: person.projectRole,
    status: person.status,
    isPrimary: contact.id === primaryContactId,
  };
}

/** Primary first, then by full name, then by id, so the order is always the same. */
function byPrimaryThenName(a, b) {
  if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
  return a.fullName.localeCompare(b.fullName) || a.id - b.id;
}

/** Partner detail: the row, the partner's own details, the full primary contact and the members. */
export function presentPartnerDetail(projectPartner) {
  const { partner } = projectPartner;
  const contact = partner.primaryContact;
  const members = projectPartner.assignedPeople
    .map((person) => presentMember(person, contact.id))
    .sort(byPrimaryThenName);
  const activeMemberCount = members.filter(({ status }) => status === 'active').length;
  const primaryAssignment = members.find(({ isPrimary }) => isPrimary);
  return {
    ...presentPartnerRow(projectPartner, activeMemberCount),
    email: partner.email,
    phoneCountry: partner.phoneCountry,
    phoneNumber: partner.phoneNumber,
    city: partner.city,
    country: partner.country,
    registeredAddress: partner.registeredAddress,
    primaryContact: {
      id: contact.id,
      fullName: contact.fullName,
      email: contact.email,
      phoneCountry: contact.phoneCountry,
      phoneNumber: contact.phoneNumber,
      designation: contact.designation,
      projectRole: primaryAssignment?.projectRole ?? null,
    },
    members,
  };
}

/** Available partner: an option of the picker. */
export function presentAvailablePartner(partner) {
  return {
    id: partner.id,
    code: formatPartnerCode(partner.codeNumber),
    name: partner.name,
    type: partner.type,
  };
}
