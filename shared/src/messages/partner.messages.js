import { LIMITS } from '../limits.js';

const { partner, partnerContact, assignedPerson } = LIMITS;

// A partner is called "organization" on screen, and an assigned person "member" (figma.md).
export const partnerMessages = {
  name: {
    required: 'Organization name is required',
    max: `Organization name must be at most ${partner.name} characters`,
    taken: 'An organization with this name already exists',
  },
  type: { invalid: 'Select an organization type' },
  partnerRole: { invalid: 'Select an organization role' },
  city: {
    required: 'City is required',
    max: `City must be at most ${partner.city} characters`,
  },
  country: { invalid: 'Select a country' },
  registeredAddress: {
    invalid: 'Registered address must be text',
    max: `Registered address must be at most ${partner.registeredAddress} characters`,
  },
  partnerId: {
    invalid: 'Choose an organization from the list',
    alreadyOnProject: 'This organization is already on this project',
  },
  primaryContact: { required: 'Enter the primary contact' },
  primaryContactId: { invalid: 'Choose a contact of this organization' },
  search: { invalid: `Search must be text of at most ${partner.name} characters` },
  // Shown in the picker when meta.total is more than the list.
  moreResults: `Showing first ${LIMITS.availablePartners.max}, refine your search`,
  status: { invalid: 'Status must be active or inactive' },
  inactiveOnProject: 'This organization is inactive on this project. Activate it to add members',
};

export const partnerContactMessages = {
  fullName: {
    required: 'Full name is required',
    max: `Full name must be at most ${partnerContact.fullName} characters`,
  },
  emailTaken: 'A person with this email already exists at this organization',
  designation: {
    invalid: 'Designation must be text',
    max: `Designation must be at most ${partnerContact.designation} characters`,
  },
  projectRole: {
    required: 'Project role is required',
    invalid: 'Project role must be text',
    max: `Project role must be at most ${assignedPerson.projectRole} characters`,
  },
  contact: { required: 'Enter the person' },
  contactId: {
    invalid: 'Choose a person from the list',
    alreadyAssigned: 'This person is already a member of this organization on this project',
  },
  choice: 'Choose an existing person or enter a new one',
};
