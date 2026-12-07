import Joi from 'joi';
import { COUNTRY_CODES } from '../constants/countries.js';
import { APP_TIME_ZONE } from '../constants/time.constants.js';
import { LIMITS } from '../limits.js';
import { authMessages as m } from '../messages/auth.messages.js';

// Field rules that several schemas share.

/** Text on one line: outer spaces are removed and inner ones become a single space. */
const line = (max) => Joi.string().trim().replace(/\s+/g, ' ').max(max);

/**
 * messages: { required, max }. `any.required` is named, not only '*', because inside a nested
 * object a parent's `any.required` message would otherwise win.
 */
export const requiredLine = (max, messages) =>
  line(max).required().messages({
    '*': messages.required,
    'any.required': messages.required,
    'string.max': messages.max,
  });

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

/** For forms where the phone is optional: no number means no country either (both null). */
export const optionalPhoneFields = {
  // Its own messages, or a parent object's `any.required` message would reach it.
  phoneCountry: Joi.any()
    .messages({ '*': m.phoneCountry.invalid, 'any.required': m.phoneCountry.invalid })
    .when('phoneNumber', {
      is: null,
      // Any country sent with an empty number is dropped, as the database keeps both or neither.
      then: Joi.any().empty(Joi.any()).default(null),
      otherwise: phoneCountryField,
    }),
  phoneNumber: optional(phoneNumberField.optional()),
};

// Dates stay text (YYYY-MM-DD), because a Date would move to another day in some time zones.
export const isCalendarDate = (text) => {
  if (typeof text !== 'string' || !/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
};

/** A required calendar date: one message for missing and invalid. */
export const calendarDate = (message) =>
  Joi.string()
    .custom((value, helpers) => (isCalendarDate(value) ? value : helpers.error('date.invalid')))
    .required()
    .messages({ '*': message });

/** Today's date (YYYY-MM-DD) in a time zone, by default the app's (`APP_TIME_ZONE`). */
export const todayIn = (timeZone = APP_TIME_ZONE, now = new Date()) =>
  // en-CA writes dates as YYYY-MM-DD.
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
