import Joi from 'joi';
import { COUNTRY_CODES } from '../constants/countries.js';
import {
  ASSIGNED_PERSON_STATUSES,
  PARTNER_ROLES,
  PARTNER_TYPES,
  PROJECT_PARTNER_STATUSES,
} from '../constants/partner.constants.js';
import { valuesOf } from '../constants/valuesOf.js';
import { LIMITS } from '../limits.js';
import {
  partnerContactMessages as cm,
  partnerMessages as m,
} from '../messages/partner.messages.js';
import { idSchema } from './common.schema.js';
import {
  choice,
  emailField,
  optional,
  optionalLine,
  optionalPhoneFields,
  requiredLine,
} from './fields.js';

const { partner, partnerContact, assignedPerson } = LIMITS;

/** An id chosen from a list in the form: one message for every problem. */
const chosenId = (message) => idSchema.messages({ '*': message });

const partnerFields = {
  name: requiredLine(partner.name, m.name),
  type: choice(valuesOf(PARTNER_TYPES), m.type.invalid).required(),
  email: emailField,
  ...optionalPhoneFields,
  city: requiredLine(partner.city, m.city),
  country: choice(COUNTRY_CODES, m.country.invalid).required(),
  registeredAddress: optionalLine(partner.registeredAddress, m.registeredAddress),
};

const partnerRole = choice(valuesOf(PARTNER_ROLES), m.partnerRole.invalid).required();

const contactFields = {
  fullName: requiredLine(partnerContact.fullName, cm.fullName),
  email: emailField,
  ...optionalPhoneFields,
  designation: optionalLine(partnerContact.designation, cm.designation),
};

const contact = (message) =>
  Joi.object(contactFields)
    .required()
    .messages({ 'any.required': message, 'object.base': message });

// Required on Add Member and Edit Member; optional for the primary contact when a partner is added.
const projectRole = requiredLine(assignedPerson.projectRole, cm.projectRole);
const optionalProjectRole = optionalLine(assignedPerson.projectRole, cm.projectRole);

const status = (values) => choice(valuesOf(values), m.status.invalid).required();

/** Add Organization: a new partner, its primary contact and its place on this project, in one step. */
export const createPartnerSchema = Joi.object({
  ...partnerFields,
  partnerRole,
  primaryContact: Joi.object({ ...contactFields, projectRole: optionalProjectRole })
    .required()
    .messages({
      'any.required': m.primaryContact.required,
      'object.base': m.primaryContact.required,
    }),
});

/** Choose an organization: an existing partner of the organization joins this project. */
export const addPartnerToProjectSchema = Joi.object({
  partnerId: chosenId(m.partnerId.invalid),
  partnerRole,
  projectRole: optionalProjectRole,
});

/** Edit Organization: the partner everywhere, its role on this project, and its primary contact. */
export const updatePartnerSchema = Joi.object({
  ...partnerFields,
  partnerRole,
  primaryContactId: chosenId(m.primaryContactId.invalid),
  primaryContact: contact(m.primaryContact.required),
});

export const projectPartnerStatusSchema = Joi.object({ status: status(PROJECT_PARTNER_STATUSES) });

export const availablePartnersQuerySchema = Joi.object({
  search: optional(Joi.string().trim().max(partner.name)).messages({ '*': m.search.invalid }),
});

/** Add Member: an existing contact of the partner, or a new one, with a project role. */
export const addMemberSchema = Joi.object({
  contactId: chosenId(cm.contactId.invalid).optional(),
  contact: contact(cm.contact.required).optional(),
  projectRole,
})
  .xor('contactId', 'contact')
  .messages({ 'object.missing': cm.choice, 'object.xor': cm.choice });

/** Edit Member: the contact's details (changed on every project of the partner) and the role here. */
export const updateMemberSchema = Joi.object({
  contact: contact(cm.contact.required),
  projectRole,
});

export const memberStatusSchema = Joi.object({ status: status(ASSIGNED_PERSON_STATUSES) });

export const projectPartnerParamsSchema = Joi.object({ projectId: idSchema, partnerId: idSchema });
export const memberParamsSchema = Joi.object({
  projectId: idSchema,
  partnerId: idSchema,
  memberId: idSchema,
});
