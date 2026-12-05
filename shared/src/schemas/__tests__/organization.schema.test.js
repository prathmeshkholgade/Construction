import {
  authMessages,
  commonMessages,
  createOrganizationSchema,
  LIMITS,
  ORGANIZATION_TYPES,
  organizationMessages as m,
  validateSchema,
} from '../../index.js';

const organization = {
  name: 'Example Builders',
  type: 'company',
  businessEmail: 'office@example.com',
  contactPhoneCountry: 'IN',
  contactPhoneNumber: '9876543210',
  website: 'https://www.example.com',
  country: 'IN',
  state: 'Maharashtra',
  city: 'Pune',
  streetAddress: '1 Example Road',
};
const validate = (changes) =>
  validateSchema(createOrganizationSchema, { ...organization, ...changes });

test('accepts a full form', () => {
  expect(validate()).toEqual({ value: organization, fields: null });
});

test('accepts every organization type', () => {
  for (const { value } of ORGANIZATION_TYPES) expect(validate({ type: value }).fields).toBeNull();
});

test.each([undefined, null, '', '  '])('an empty website (%j) becomes null', (website) => {
  expect(validate({ website }).value.website).toBeNull();
});

test.each(['name', 'state', 'city', 'streetAddress'])('%s is required and limited', (field) => {
  const max = LIMITS.organization[field];
  expect(validate({ [field]: 'a'.repeat(max) }).fields).toBeNull();
  expect(validate({ [field]: 'a'.repeat(max + 1) }).fields).toEqual({ [field]: [m[field].max] });
  for (const empty of [undefined, '', '  ', 5]) {
    expect(validate({ [field]: empty }).fields).toEqual({ [field]: [m[field].required] });
  }
});

test('the website may have 255 characters, not 256', () => {
  const website = `https://example.com/${'a'.repeat(235)}`;
  expect(website).toHaveLength(LIMITS.organization.website);
  expect(validate({ website }).fields).toBeNull();
  expect(validate({ website: `${website}a` }).fields).toEqual({ website: [m.website.max] });
});

test.each([
  ['type', undefined, m.type.invalid],
  ['type', 'Company', m.type.invalid],
  ['country', '', m.country.invalid],
  ['country', 'India', m.country.invalid],
  ['businessEmail', '', authMessages.email.required],
  ['businessEmail', 'office', authMessages.email.invalid],
  ['contactPhoneCountry', 'XX', authMessages.phoneCountry.invalid],
  ['contactPhoneNumber', '', authMessages.phoneNumber.required],
  ['contactPhoneNumber', '123', authMessages.phoneNumber.invalid],
  ['website', 'www.example.com', m.website.invalid],
  ['website', 'ftp://example.com', m.website.invalid],
  ['website', 'javascript:alert(1)', m.website.invalid],
  ['ownerId', 1, commonMessages.unknownField],
  ['status', 'active', commonMessages.unknownField],
])('rejects %s %j', (field, value, message) => {
  expect(validate({ [field]: value }).fields).toEqual({ [field]: [message] });
});
