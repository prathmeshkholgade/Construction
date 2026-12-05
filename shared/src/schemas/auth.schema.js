import Joi from 'joi';
import { DEPARTMENTS } from '../constants/auth.constants.js';
import { valuesOf } from '../constants/valuesOf.js';
import { ERROR_CODES } from '../errors/codes.js';
import { LIMITS } from '../limits.js';
import { authMessages as m } from '../messages/auth.messages.js';
import {
  choice,
  emailField,
  optional,
  optionalLine,
  phoneCountryField,
  phoneNumberField,
  requiredLine,
} from './fields.js';

const { user, password, verificationCode } = LIMITS;

const requiredPassword = Joi.string().required().messages({ '*': m.password.required });

// Never trimmed or changed. TextEncoder, because Joi's own byte length does not work in a browser.
const newPassword = Joi.string()
  .min(password.min)
  .pattern(/\p{L}.*\p{Nd}|\p{Nd}.*\p{L}/su)
  .custom((value, helpers) =>
    new TextEncoder().encode(value).length > password.maxBytes
      ? helpers.error('password.tooLong')
      : value,
  )
  .required()
  .messages({
    'any.required': m.password.required,
    'string.base': m.password.required,
    'string.empty': m.password.required,
    'string.min': m.password.min,
    'string.pattern.base': m.password.letterAndNumber,
    'password.tooLong': m.password.max,
  });

const confirmPassword = Joi.string()
  .custom((value, helpers) =>
    value === helpers.state.ancestors[0].password ? value : helpers.error('password.mismatch'),
  )
  .required()
  .messages({ '*': m.confirmPassword.required, 'password.mismatch': m.confirmPassword.mismatch });

// 32 random bytes in base64url.
const resetToken = Joi.string()
  .pattern(/^[A-Za-z0-9_-]{43}$/)
  .required()
  .messages({ '*': ERROR_CODES.RESET_LINK_INVALID.message });

export const signUpSchema = Joi.object({
  fullName: requiredLine(user.fullName, m.fullName),
  email: emailField,
  phoneCountry: phoneCountryField,
  phoneNumber: phoneNumberField,
  password: newPassword,
  confirmPassword,
});

// The password rules are not checked here: a wrong password gets the same answer whatever it is.
export const loginSchema = Joi.object({
  email: emailField,
  password: requiredPassword,
  rememberDevice: Joi.boolean().default(false).messages({ '*': m.rememberDevice.invalid }),
});

export const verifyEmailSchema = Joi.object({
  code: Joi.string()
    .trim()
    .pattern(new RegExp(`^[0-9]{${verificationCode.length}}$`))
    .required()
    .messages({
      'any.required': m.code.required,
      'string.base': m.code.required,
      'string.empty': m.code.required,
      'string.pattern.base': m.code.invalid,
    }),
});

export const changeEmailSchema = Joi.object({ email: emailField });

export const forgotPasswordSchema = Joi.object({ email: emailField });

export const resetLinkSchema = Joi.object({ token: resetToken });

export const resetPasswordSchema = Joi.object({
  token: resetToken,
  password: newPassword,
  confirmPassword,
});

// The photo is a file, so it is checked with checkImage, not here.
export const profileSchema = Joi.object({
  firstName: requiredLine(user.firstName, m.firstName),
  lastName: requiredLine(user.lastName, m.lastName),
  displayName: optionalLine(user.displayName, m.displayName),
  phoneCountry: phoneCountryField,
  phoneNumber: phoneNumberField,
  jobTitle: optionalLine(user.jobTitle, m.jobTitle),
  department: optional(choice(valuesOf(DEPARTMENTS), m.department.invalid)),
  removePhoto: Joi.boolean().default(false).messages({ '*': m.removePhoto.invalid }),
});
