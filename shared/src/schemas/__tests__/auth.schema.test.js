import {
  authMessages as m,
  changeEmailSchema,
  commonMessages,
  DEPARTMENTS,
  ERROR_CODES,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  resetLinkSchema,
  resetPasswordSchema,
  signUpSchema,
  validateSchema,
  verifyEmailSchema,
} from '../../index.js';

const signUp = {
  fullName: 'Asha Rao',
  email: 'asha@example.com',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
  password: 'building1',
  confirmPassword: 'building1',
};
const profile = {
  firstName: 'Asha',
  lastName: 'Rao',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
};
const token = 'A-_0'.repeat(11).slice(0, 43);

const fieldsOf = (schema, valid, changes) =>
  validateSchema(schema, { ...valid, ...changes }).fields;
const valueOf = (schema, valid, changes) => {
  const { value, fields } = validateSchema(schema, { ...valid, ...changes });
  expect(fields).toBeNull();
  return value;
};

// One email rule on every form, because an address with other letters must never reach a query.
describe.each([
  ['sign up', signUpSchema, signUp],
  ['login', loginSchema, { email: signUp.email, password: 'x' }],
  ['change email', changeEmailSchema, { email: signUp.email }],
  ['forgot password', forgotPasswordSchema, { email: signUp.email }],
])('email on %s', (_name, schema, valid) => {
  const local = 'a'.repeat(64);
  const longest = `${local}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.com`;

  test('is trimmed and lower case, and may have 254 characters', () => {
    expect(valueOf(schema, valid, { email: '  Asha@Example.COM ' }).email).toBe('asha@example.com');
    expect(longest).toHaveLength(254);
    expect(valueOf(schema, valid, { email: longest }).email).toBe(longest);
  });

  test.each([
    [undefined, m.email.required],
    [null, m.email.required],
    ['', m.email.required],
    ['   ', m.email.required],
    [5, m.email.required],
    ['asha', m.email.invalid],
    ['asha@example', m.email.invalid],
    ['josé@example.com', m.email.invalid],
    ['asha@exämple.com', m.email.invalid],
    ['asha@example.com\nbcc: x@example.com', m.email.invalid],
  ])('rejects %j', (email, message) => {
    expect(fieldsOf(schema, valid, { email })).toEqual({ email: [message] });
  });

  test('rejects 255 characters', () => {
    expect(fieldsOf(schema, valid, { email: longest.replace('.com', '.info') }).email).toContain(
      m.email.max,
    );
  });
});

describe.each([
  ['sign up', signUpSchema, signUp],
  ['profile', profileSchema, profile],
])('phone on %s', (_name, schema, valid) => {
  test.each([
    ['(555) 019-2834', '5550192834'],
    ['98765 43210', '9876543210'],
    ['1234', '1234'],
    ['1'.repeat(14), '1'.repeat(14)],
  ])('keeps only the digits of %j', (phoneNumber, expected) => {
    expect(valueOf(schema, valid, { phoneNumber }).phoneNumber).toBe(expected);
  });

  test.each([
    ['phoneNumber', undefined, m.phoneNumber.required],
    ['phoneNumber', '', m.phoneNumber.required],
    ['phoneNumber', '  ', m.phoneNumber.required],
    ['phoneNumber', 9876543210, m.phoneNumber.required],
    ['phoneNumber', '123', m.phoneNumber.invalid],
    ['phoneNumber', '1'.repeat(15), m.phoneNumber.invalid],
    ['phoneNumber', '+919876543210', m.phoneNumber.invalid],
    ['phoneNumber', '98765abcde', m.phoneNumber.invalid],
    ['phoneNumber', '९८७६५४३२१०', m.phoneNumber.invalid],
    ['phoneCountry', undefined, m.phoneCountry.invalid],
    ['phoneCountry', '', m.phoneCountry.invalid],
    ['phoneCountry', 'XX', m.phoneCountry.invalid],
    ['phoneCountry', '+91', m.phoneCountry.invalid],
  ])('rejects %s %j', (field, value, message) => {
    expect(fieldsOf(schema, valid, { [field]: value })).toEqual({ [field]: [message] });
  });
});

describe.each([
  ['sign up', signUpSchema, signUp],
  ['reset password', resetPasswordSchema, { token, password: 'building1' }],
])('new password on %s', (_name, schema, valid) => {
  const check = (password, confirmPassword = password) =>
    fieldsOf(schema, valid, { password, confirmPassword });

  test.each([
    ['abcdefg1'],
    ['1234567a'],
    [' spaces are kept 1 '],
    ['पासवर्ड१२'],
    ['a1\nbcdefgh'],
    [`a1${'x'.repeat(70)}`],
  ])('accepts %j unchanged', (password) => {
    expect(valueOf(schema, valid, { password, confirmPassword: password }).password).toBe(password);
  });

  test.each([
    [undefined, [m.password.required]],
    ['', [m.password.required]],
    [12345678, [m.password.required]],
    ['abcdef1', [m.password.min]],
    ['abcdefgh', [m.password.letterAndNumber]],
    ['12345678', [m.password.letterAndNumber]],
    ['abc', [m.password.min, m.password.letterAndNumber]],
    [`a1${'x'.repeat(71)}`, [m.password.max]],
    [`a1${'é'.repeat(36)}`, [m.password.max]], // 38 characters, but 74 bytes
  ])('rejects %j', (password, messages) => {
    expect(check(password, password ?? 'x').password).toEqual(messages);
  });

  test.each([
    [undefined, m.confirmPassword.required],
    ['', m.confirmPassword.required],
    ['building2', m.confirmPassword.mismatch],
    ['building1 ', m.confirmPassword.mismatch],
  ])('rejects the confirmation %j', (confirmPassword, message) => {
    expect(fieldsOf(schema, { ...valid, password: 'building1' }, { confirmPassword })).toEqual({
      confirmPassword: [message],
    });
  });
});

describe('signUpSchema', () => {
  test('accepts a full form and tidies the spaces in the name', () => {
    expect(valueOf(signUpSchema, signUp, { fullName: '  Asha   Rao ' })).toEqual(signUp);
    expect(valueOf(signUpSchema, signUp, { fullName: 'a'.repeat(100) }).fullName).toHaveLength(100);
  });

  test.each([
    [undefined, m.fullName.required],
    ['   ', m.fullName.required],
    ['a'.repeat(101), m.fullName.max],
  ])('rejects the full name %j', (fullName, message) => {
    expect(fieldsOf(signUpSchema, signUp, { fullName })).toEqual({ fullName: [message] });
  });

  test('reports every empty field at once', () => {
    expect(validateSchema(signUpSchema, {}).fields).toEqual({
      fullName: [m.fullName.required],
      email: [m.email.required],
      phoneCountry: [m.phoneCountry.invalid],
      phoneNumber: [m.phoneNumber.required],
      password: [m.password.required],
      confirmPassword: [m.confirmPassword.required],
    });
  });

  test.each(['role', 'status', 'emailVerifiedAt'])('refuses %s from the client', (key) => {
    expect(fieldsOf(signUpSchema, signUp, { [key]: 'x' })).toEqual({
      [key]: [commonMessages.unknownField],
    });
  });
});

describe('loginSchema', () => {
  const login = { email: signUp.email, password: 'x' };

  test('does not apply the rules of a new password', () => {
    expect(valueOf(loginSchema, login)).toEqual({ ...login, rememberDevice: false });
    expect(valueOf(loginSchema, login, { rememberDevice: true }).rememberDevice).toBe(true);
  });

  test.each([
    ['password', '', m.password.required],
    ['password', undefined, m.password.required],
    ['rememberDevice', 'maybe', m.rememberDevice.invalid],
  ])('rejects %s %j', (field, value, message) => {
    expect(fieldsOf(loginSchema, login, { [field]: value })).toEqual({ [field]: [message] });
  });
});

describe('verifyEmailSchema', () => {
  test('accepts 6 digits, also with a leading zero', () => {
    expect(validateSchema(verifyEmailSchema, { code: ' 012345 ' }).value).toEqual({
      code: '012345',
    });
  });

  test.each([
    [undefined, m.code.required],
    ['', m.code.required],
    [123456, m.code.required],
    ['12345', m.code.invalid],
    ['1234567', m.code.invalid],
    ['12345a', m.code.invalid],
  ])('rejects %j', (code, message) => {
    expect(validateSchema(verifyEmailSchema, { code }).fields).toEqual({ code: [message] });
  });
});

describe('reset link', () => {
  test('accepts 43 base64url characters', () => {
    expect(validateSchema(resetLinkSchema, { token }).fields).toBeNull();
  });

  test.each([undefined, '', token.slice(1), `${token}A`, `${token.slice(1)}+`])(
    'rejects %j',
    (bad) => {
      const fields = { token: [ERROR_CODES.RESET_LINK_INVALID.message] };
      expect(validateSchema(resetLinkSchema, { token: bad }).fields).toEqual(fields);
      const passwords = { password: 'building1', confirmPassword: 'building1' };
      expect(validateSchema(resetPasswordSchema, { ...passwords, token: bad }).fields).toEqual(
        fields,
      );
    },
  );
});

describe('profileSchema', () => {
  const empty = { displayName: null, jobTitle: null, department: null, removePhoto: false };

  test('turns empty optional fields into null', () => {
    expect(valueOf(profileSchema, profile)).toEqual({ ...profile, ...empty });
    expect(
      valueOf(profileSchema, profile, { displayName: ' ', jobTitle: '', department: '' }),
    ).toEqual({ ...profile, ...empty });
    expect(
      valueOf(profileSchema, profile, { displayName: null, jobTitle: null, department: null }),
    ).toEqual({ ...profile, ...empty });
  });

  test('accepts every department and the text values of a multipart form', () => {
    for (const { value } of DEPARTMENTS) {
      expect(valueOf(profileSchema, profile, { department: value }).department).toBe(value);
    }
    expect(valueOf(profileSchema, profile, { removePhoto: 'true' }).removePhoto).toBe(true);
  });

  test.each(['firstName', 'lastName', 'displayName', 'jobTitle'])(
    '%s may have 100 characters, not 101',
    (field) => {
      expect(valueOf(profileSchema, profile, { [field]: 'a'.repeat(100) })[field]).toHaveLength(
        100,
      );
      expect(fieldsOf(profileSchema, profile, { [field]: 'a'.repeat(101) })).toEqual({
        [field]: [m[field].max],
      });
    },
  );

  test.each([
    ['firstName', '', m.firstName.required],
    ['lastName', ' ', m.lastName.required],
    ['lastName', undefined, m.lastName.required],
    ['displayName', 5, m.displayName.invalid],
    ['jobTitle', {}, m.jobTitle.invalid],
    ['department', 'Operations', m.department.invalid],
    ['removePhoto', 'maybe', m.removePhoto.invalid],
    ['email', 'new@example.com', commonMessages.unknownField],
  ])('rejects %s %j', (field, value, message) => {
    expect(fieldsOf(profileSchema, profile, { [field]: value })).toEqual({ [field]: [message] });
  });
});
