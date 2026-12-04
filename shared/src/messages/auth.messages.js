import { LIMITS } from '../limits.js';

const { user, password, phone, verificationCode } = LIMITS;

export const authMessages = {
  fullName: {
    required: 'Full name is required',
    max: `Full name must be at most ${user.fullName} characters`,
  },
  email: {
    required: 'Email is required',
    invalid: 'Enter a valid email address',
    max: `Email must be at most ${LIMITS.email} characters`,
    taken: 'An account with this email already exists',
  },
  phoneCountry: { invalid: 'Select a country code' },
  phoneNumber: {
    required: 'Phone number is required',
    invalid: `Phone number must have ${phone.min} to ${phone.max} digits, without the country code`,
  },
  password: {
    required: 'Password is required',
    min: `Password must be at least ${password.min} characters`,
    max: 'Password is too long',
    letterAndNumber: 'Password must contain at least one letter and one number',
  },
  confirmPassword: {
    required: 'Confirm your password',
    mismatch: 'Passwords do not match',
  },
  rememberDevice: { invalid: 'Remember this device must be on or off' },
  code: {
    required: 'Enter the verification code',
    invalid: `The code must have ${verificationCode.length} digits`,
    wrong: 'This code is not correct',
    expired: 'This code has expired. Request a new one',
    noAttemptsLeft: 'Too many wrong attempts. Request a new code',
  },
  firstName: {
    required: 'First name is required',
    max: `First name must be at most ${user.firstName} characters`,
  },
  lastName: {
    required: 'Last name is required',
    max: `Last name must be at most ${user.lastName} characters`,
  },
  displayName: {
    invalid: 'Display name must be text',
    max: `Display name must be at most ${user.displayName} characters`,
  },
  jobTitle: {
    invalid: 'Job title must be text',
    max: `Job title must be at most ${user.jobTitle} characters`,
  },
  department: { invalid: 'Select a department from the list' },
  removePhoto: { invalid: 'Remove photo must be on or off' },
  // Not about one field: shown in the alert above a form, or as a short message.
  tooManyCodes: 'You have requested too many codes. Please try again later',
  waitForCode: 'Please wait a minute before requesting another code',
  codeSent: 'We have sent you a new code',
  sessionEnded: 'Your session has ended. Please log in again',
  socialNotAvailable: 'This sign-in option is not available yet',
};
