import Joi from 'joi';
import { COUNTRY_CODES } from '../constants/countries.js';
import { ORGANIZATION_TYPES } from '../constants/organization.constants.js';
import { valuesOf } from '../constants/valuesOf.js';
import { LIMITS } from '../limits.js';
import { organizationMessages as m } from '../messages/organization.messages.js';
import {
  choice,
  emailField,
  optional,
  phoneCountryField,
  phoneNumberField,
  requiredLine,
} from './fields.js';

const { organization } = LIMITS;

// The logo is a file, so it is checked with checkImage, not here.
export const createOrganizationSchema = Joi.object({
  name: requiredLine(organization.name, m.name),
  type: choice(valuesOf(ORGANIZATION_TYPES), m.type.invalid).required(),
  businessEmail: emailField,
  contactPhoneCountry: phoneCountryField,
  contactPhoneNumber: phoneNumberField,
  website: optional(
    Joi.string()
      .trim()
      .max(organization.website)
      .uri({ scheme: ['http', 'https'] }),
  ).messages({ '*': m.website.invalid, 'string.max': m.website.max }),
  country: choice(COUNTRY_CODES, m.country.invalid).required(),
  state: requiredLine(organization.state, m.state),
  city: requiredLine(organization.city, m.city),
  streetAddress: requiredLine(organization.streetAddress, m.streetAddress),
});
