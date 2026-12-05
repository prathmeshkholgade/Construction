import {
  addMemberSchema,
  addPartnerToProjectSchema,
  ASSIGNED_PERSON_STATUSES,
  authMessages,
  availablePartnersQuerySchema,
  commonMessages,
  createPartnerSchema,
  LIMITS,
  memberParamsSchema,
  memberStatusSchema,
  PARTNER_ROLES,
  PARTNER_TYPES,
  partnerContactMessages as cm,
  partnerMessages as m,
  projectPartnerParamsSchema,
  projectPartnerStatusSchema,
  updateMemberSchema,
  updatePartnerSchema,
  validateSchema,
} from '../../index.js';

const contact = {
  fullName: 'Rajesh Kumar',
  email: 'rajesh.kumar@apexinfra.com',
  phoneCountry: 'IN',
  phoneNumber: '9811122334',
  designation: 'Director of Operations',
};
const partner = {
  name: 'Apex Infra & Engineering Pvt Ltd',
  type: 'contractor',
  partnerRole: 'main_contractor',
  email: 'contact@apexinfra.com',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
  city: 'Bhopal',
  country: 'IN',
  registeredAddress: '12 MP Nagar, Bhopal 462011',
};
const newPartner = { ...partner, primaryContact: { ...contact, projectRole: 'Site Lead' } };
const create = (changes) => validateSchema(createPartnerSchema, { ...newPartner, ...changes });
const createContact = (changes) =>
  create({ primaryContact: { ...newPartner.primaryContact, ...changes } });

describe('createPartnerSchema (Add Organization)', () => {
  test('accepts a full form unchanged', () => {
    expect(create()).toEqual({ value: newPartner, fields: null });
  });

  test('optional fields left empty become null, and the email is lower case', () => {
    const { value, fields } = create({
      email: ' Contact@ApexInfra.com ',
      phoneNumber: '',
      registeredAddress: '  ',
      primaryContact: { fullName: 'Rajesh Kumar', email: 'r@apexinfra.com', projectRole: '' },
    });
    expect(fields).toBeNull();
    expect(value).toMatchObject({
      email: 'contact@apexinfra.com',
      phoneCountry: null,
      phoneNumber: null,
      registeredAddress: null,
      primaryContact: {
        phoneCountry: null,
        phoneNumber: null,
        designation: null,
        projectRole: null,
      },
    });
  });

  test('a country code sent without a number is dropped', () => {
    expect(create({ phoneNumber: '' }).value.phoneCountry).toBeNull();
  });

  test('a number needs a country code', () => {
    expect(create({ phoneCountry: undefined }).fields).toEqual({
      phoneCountry: [authMessages.phoneCountry.invalid],
    });
    expect(createContact({ phoneCountry: '' }).fields).toEqual({
      'primaryContact.phoneCountry': [authMessages.phoneCountry.invalid],
    });
  });

  test('a phone number keeps only digits and has 4 to 14 of them', () => {
    expect(create({ phoneNumber: '(987) 654-3210' }).value.phoneNumber).toBe('9876543210');
    for (const phoneNumber of ['123', '1'.repeat(15), '98765x']) {
      expect(create({ phoneNumber }).fields).toEqual({
        phoneNumber: [authMessages.phoneNumber.invalid],
      });
    }
  });

  test('accepts every partner type and role', () => {
    for (const { value } of PARTNER_TYPES) expect(create({ type: value }).fields).toBeNull();
    for (const { value } of PARTNER_ROLES) expect(create({ partnerRole: value }).fields).toBeNull();
  });

  test.each([
    ['type', m.type.invalid],
    ['partnerRole', m.partnerRole.invalid],
    ['country', m.country.invalid],
  ])('%s must be one of the list', (field, message) => {
    for (const wrong of [undefined, '', 'unknown']) {
      expect(create({ [field]: wrong }).fields).toEqual({ [field]: [message] });
    }
  });

  test.each([
    ['name', LIMITS.partner.name],
    ['city', LIMITS.partner.city],
  ])('%s is required and limited', (field, max) => {
    expect(create({ [field]: 'a'.repeat(max) }).fields).toBeNull();
    expect(create({ [field]: 'a'.repeat(max + 1) }).fields).toEqual({ [field]: [m[field].max] });
    for (const empty of [undefined, '', '  ', 5]) {
      expect(create({ [field]: empty }).fields).toEqual({ [field]: [m[field].required] });
    }
  });

  test('the registered address is limited', () => {
    const max = LIMITS.partner.registeredAddress;
    expect(create({ registeredAddress: 'a'.repeat(max) }).fields).toBeNull();
    expect(create({ registeredAddress: 'a'.repeat(max + 1) }).fields).toEqual({
      registeredAddress: [m.registeredAddress.max],
    });
    expect(create({ registeredAddress: 5 }).fields).toEqual({
      registeredAddress: [m.registeredAddress.invalid],
    });
  });

  test('the company email uses the account email rules', () => {
    expect(create({ email: 'not-an-email' }).fields).toEqual({
      email: [authMessages.email.invalid],
    });
    expect(create({ email: '' }).fields).toEqual({ email: [authMessages.email.required] });
  });

  test('the primary contact is required', () => {
    for (const primaryContact of [undefined, 'Rajesh']) {
      expect(create({ primaryContact }).fields).toEqual({
        primaryContact: [m.primaryContact.required],
      });
    }
  });

  test('each primary contact field shows its own message, not the parent one', () => {
    expect(createContact({ fullName: undefined }).fields).toEqual({
      'primaryContact.fullName': [cm.fullName.required],
    });
    expect(createContact({ email: undefined }).fields).toEqual({
      'primaryContact.email': [authMessages.email.required],
    });
  });

  test.each([
    ['fullName', LIMITS.partnerContact.fullName, cm.fullName.max],
    ['designation', LIMITS.partnerContact.designation, cm.designation.max],
    ['projectRole', LIMITS.assignedPerson.projectRole, cm.projectRole.max],
  ])('primary contact %s is limited', (field, max, message) => {
    expect(createContact({ [field]: 'a'.repeat(max) }).fields).toBeNull();
    expect(createContact({ [field]: 'a'.repeat(max + 1) }).fields).toEqual({
      [`primaryContact.${field}`]: [message],
    });
  });

  test('unknown fields are refused, also inside the contact', () => {
    expect(create({ codeNumber: 7 }).fields).toEqual({ codeNumber: [commonMessages.unknownField] });
    expect(createContact({ isPrimary: true }).fields).toEqual({
      'primaryContact.isPrimary': [commonMessages.unknownField],
    });
  });
});

describe('addPartnerToProjectSchema (Choose an organization)', () => {
  const add = (changes) =>
    validateSchema(addPartnerToProjectSchema, {
      partnerId: 4,
      partnerRole: 'architect',
      ...changes,
    });

  test('accepts a chosen partner, with an optional project role', () => {
    expect(add()).toEqual({
      value: { partnerId: 4, partnerRole: 'architect', projectRole: null },
      fields: null,
    });
    expect(add({ partnerId: '4', projectRole: ' Lead ' }).value).toMatchObject({
      partnerId: 4,
      projectRole: 'Lead',
    });
  });

  test.each([undefined, '', 0, -1, 1.5, 'four', LIMITS.id.max + 1])(
    'refuses the partner id %j',
    (partnerId) => {
      expect(add({ partnerId }).fields).toEqual({ partnerId: [m.partnerId.invalid] });
    },
  );

  test('the partner role is required', () => {
    expect(add({ partnerRole: undefined }).fields).toEqual({
      partnerRole: [m.partnerRole.invalid],
    });
  });
});

describe('updatePartnerSchema (Edit Organization)', () => {
  const edit = (changes) =>
    validateSchema(updatePartnerSchema, {
      ...partner,
      primaryContactId: 9,
      primaryContact: contact,
      ...changes,
    });

  test('accepts the filled-in form', () => {
    expect(edit().fields).toBeNull();
  });

  test('the primary contact id is required and never null', () => {
    for (const primaryContactId of [undefined, null, '', 0]) {
      expect(edit({ primaryContactId }).fields).toEqual({
        primaryContactId: [m.primaryContactId.invalid],
      });
    }
  });

  test('the project role is not part of Edit Organization', () => {
    expect(edit({ primaryContact: { ...contact, projectRole: 'Lead' } }).fields).toEqual({
      'primaryContact.projectRole': [commonMessages.unknownField],
    });
  });
});

describe('statuses', () => {
  test.each([
    [projectPartnerStatusSchema, ['active', 'inactive']],
    [memberStatusSchema, ASSIGNED_PERSON_STATUSES.map(({ value }) => value)],
  ])('accepts only active and inactive', (schema, values) => {
    for (const status of values) expect(validateSchema(schema, { status }).fields).toBeNull();
    for (const status of [undefined, '', 'deleted']) {
      expect(validateSchema(schema, { status }).fields).toEqual({ status: [m.status.invalid] });
    }
  });
});

describe('availablePartnersQuerySchema', () => {
  test('the list returns at most 50, and the picker says so', () => {
    expect(LIMITS.availablePartners.max).toBe(50);
    expect(m.moreResults).toBe('Showing first 50, refine your search');
  });

  test('the search is optional, trimmed and limited', () => {
    expect(validateSchema(availablePartnersQuerySchema, {}).value).toEqual({ search: null });
    expect(validateSchema(availablePartnersQuerySchema, { search: ' apex ' }).value).toEqual({
      search: 'apex',
    });
    expect(
      validateSchema(availablePartnersQuerySchema, { search: 'a'.repeat(LIMITS.partner.name + 1) })
        .fields,
    ).toEqual({ search: [m.search.invalid] });
  });
});

describe('addMemberSchema (Add Member)', () => {
  const addMember = (changes) =>
    validateSchema(addMemberSchema, { projectRole: 'Site Engineer', ...changes });

  test('accepts an existing contact or a new one', () => {
    expect(addMember({ contactId: '12' }).value).toEqual({
      contactId: 12,
      projectRole: 'Site Engineer',
    });
    expect(addMember({ contact }).value).toEqual({ contact, projectRole: 'Site Engineer' });
  });

  test('needs exactly one of the two', () => {
    expect(addMember().fields).toEqual({ _form: [cm.choice] });
    expect(addMember({ contactId: 12, contact }).fields).toEqual({ _form: [cm.choice] });
  });

  test('the project role is required', () => {
    for (const projectRole of [undefined, '', '  ']) {
      expect(addMember({ contactId: 12, projectRole }).fields).toEqual({
        projectRole: [cm.projectRole.required],
      });
    }
  });

  test('a wrong contact id or contact shows its own message', () => {
    expect(addMember({ contactId: 'x' }).fields).toEqual({ contactId: [cm.contactId.invalid] });
    expect(addMember({ contact: 'x' }).fields).toEqual({ contact: [cm.contact.required] });
    expect(addMember({ contact: { ...contact, fullName: '' } }).fields).toEqual({
      'contact.fullName': [cm.fullName.required],
    });
  });
});

describe('updateMemberSchema (Edit Member)', () => {
  test('needs the contact and the project role', () => {
    expect(
      validateSchema(updateMemberSchema, { contact, projectRole: 'Site Engineer' }).fields,
    ).toBeNull();
    expect(validateSchema(updateMemberSchema, {}).fields).toEqual({
      contact: [cm.contact.required],
      projectRole: [cm.projectRole.required],
    });
  });
});

test('route params are positive ids', () => {
  expect(
    validateSchema(memberParamsSchema, { projectId: '1', partnerId: '2', memberId: '3' }).value,
  ).toEqual({ projectId: 1, partnerId: 2, memberId: 3 });
  expect(
    validateSchema(projectPartnerParamsSchema, { projectId: '1', partnerId: 'x' }).fields,
  ).toEqual({ partnerId: [commonMessages.id.invalid] });
});
