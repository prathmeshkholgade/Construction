import { partnerContactMessages, partnerMessages } from '@construction/shared';
import { UniqueConstraintError } from 'sequelize';
import { ExpressError } from '../../utils/ExpressError.js';

// The unique keys of this module that a user can hit, with the field and shared message of the
// 422 (README "Interfaces"). Services check first; these keys are the safety net for races.
const DUPLICATES = {
  uq_partners_organization_id_name: { field: 'name', message: partnerMessages.name.taken },
  uq_partner_contacts_partner_id_email: {
    field: 'contact.email',
    message: partnerContactMessages.emailTaken,
  },
  uq_project_partners_project_id_partner_id: {
    field: 'partnerId',
    message: partnerMessages.partnerId.alreadyOnProject,
  },
  uq_assigned_people_project_partner_id_partner_contact_id: {
    field: 'contactId',
    message: partnerContactMessages.contactId.alreadyAssigned,
  },
};

/** The name of the unique key in a MySQL duplicate error ("for key 'table.key_name'"). */
export function duplicateKeyName(error) {
  if (!(error instanceof UniqueConstraintError)) return null;
  const match = /for key '(?:[^'.]+\.)?([^']+)'/.exec(error.parent?.sqlMessage ?? '');
  return match?.[1] ?? null;
}

/**
 * A duplicate on one of this module's unique keys becomes a 422 field error with its shared
 * message; anything else is returned unchanged. `fields` renames a field for one endpoint
 * (for example the contact email is `primaryContact.email` in Edit Organization).
 */
export function toDuplicateFieldError(error, { fields = {}, details } = {}) {
  const key = duplicateKeyName(error);
  const duplicate = DUPLICATES[key];
  if (!duplicate) return error;
  const field = fields[key] ?? duplicate.field;
  return new ExpressError('VALIDATION_ERROR', {
    fields: { [field]: [duplicate.message] },
    details,
    cause: error,
  });
}
