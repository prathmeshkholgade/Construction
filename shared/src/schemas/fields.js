import Joi from 'joi';
import { COUNTRY_CODES } from '../constants/countries.js';
import { LIMITS } from '../limits.js';
import { authMessages as m } from '../messages/auth.messages.js';

// Field rules that several schemas share.

/** Text on one line: outer spaces are removed and inner ones become a single space. */
const line = (max) => Joi.string().trim().replace(/\s+/g, ' ').max(max);

/** messages: { required, max } */
export const requiredLine = (max, messages) =>
  line(max).required().messages({ '*': messages.required, 'string.max': messages.max });

/** An optional field that was left empty becomes null, as it is stored. */
export const optional = (schema) => schema.empty(Joi.valid('', null)).default(null);

/** messages: { invalid, max } */
export const optionalLine = (max, messages) =>
  optional(line(max)).messages({ '*': messages.invalid, 'string.max': messages.max });

/** One message for a missing and for an unknown choice. */
export const choice = (values, message) =>
  Joi.string()
    .valid(...values)
    .messages({ '*': message });

// ASCII only: the email columns are ascii, and look-alike letters could take over an account.
export const emailField = Joi.string()
  .trim()
  .lowercase()
  .max(LIMITS.email)
  .email({ tlds: { allow: false }, allowUnicode: false })
  .required()
  .messages({
    'any.required': m.email.required,
    'string.base': m.email.required,
    'string.empty': m.email.required,
    'string.max': m.email.max,
    'string.email': m.email.invalid,
  });

export const phoneCountryField = choice(COUNTRY_CODES, m.phoneCountry.invalid).required();

/** People type (555) 019-2834. Only the digits are kept. */
export const phoneNumberField = Joi.string()
  .replace(/[\s().-]/g, '')
  .pattern(new RegExp(`^[0-9]{${LIMITS.phone.min},${LIMITS.phone.max}}$`))
  .required()
  .messages({
    'any.required': m.phoneNumber.required,
    'string.base': m.phoneNumber.required,
    'string.empty': m.phoneNumber.required,
    'string.pattern.base': m.phoneNumber.invalid,
  });
