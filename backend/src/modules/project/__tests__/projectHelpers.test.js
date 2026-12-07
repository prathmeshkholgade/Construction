import { commonMessages, partnerContactMessages, partnerMessages } from '@construction/shared';
import { Router } from 'express';
import { UniqueConstraintError } from 'sequelize';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { sequelize } from '../../../models/index.js';
import {
  createAssignedPerson,
  createOrganization,
  createPartner,
  createPartnerContact,
  createProject,
  createProjectPartner,
  createUser,
} from '../../../test/factories.js';
import { asyncWrap } from '../../../utils/asyncWrap.js';
import { ExpressError } from '../../../utils/ExpressError.js';
import { formatGateCode, formatPartnerCode } from '../../../utils/publicIds.js';
import { duplicateKeyName, toDuplicateFieldError } from '../duplicates.js';

afterAll(() => sequelize.close());

describe('codes', () => {
  test.each([
    [1, 'PTR-001'],
    [999, 'PTR-999'],
    [1000, 'PTR-1000'],
  ])('partner %i is shown as %s', (codeNumber, expected) => {
    expect(formatPartnerCode(codeNumber)).toBe(expected);
  });

  test.each([
    [1, 'GATE-01'],
    [99, 'GATE-99'],
    [100, 'GATE-100'],
  ])('gate %i is shown as %s', (gateNumber, expected) => {
    expect(formatGateCode(gateNumber)).toBe(expected);
  });
});

describe('error details', () => {
  const routes = Router();
  const failures = {
    withDetails: new ExpressError('VALIDATION_ERROR', {
      fields: { name: [partnerMessages.name.taken] },
      details: { existingPartnerId: 12 },
    }),
    withoutDetails: new ExpressError('VALIDATION_ERROR', {
      fields: { name: [partnerMessages.name.taken] },
    }),
  };
  routes.get(
    '/fail/:name',
    asyncWrap(async (req) => {
      throw failures[req.params.name];
    }),
  );
  const app = createApp({ routes });

  test('an error with details returns them next to the fields', async () => {
    const res = await request(app).get('/api/fail/withDetails');
    expect(res.status).toBe(422);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: commonMessages.invalidInput,
        fields: { name: [partnerMessages.name.taken] },
        details: { existingPartnerId: 12 },
      },
    });
  });

  test('an error without details has no details key', async () => {
    const res = await request(app).get('/api/fail/withoutDetails');
    expect(res.body.error).not.toHaveProperty('details');
  });
});

describe('duplicate keys become field errors', () => {
  // Real duplicates from the test database, in a transaction that is rolled back.
  let t;
  beforeEach(async () => {
    t = await sequelize.transaction();
  });
  afterEach(() => t.rollback());

  const caught = (promise) =>
    promise.then(
      () => null,
      (error) => error,
    );

  async function setUp() {
    const owner = await createUser(t);
    const organization = await createOrganization(t, owner);
    const project = await createProject(t, organization, owner);
    const partner = await createPartner(t, organization, owner, { name: 'Apex Builders' });
    const projectPartner = await createProjectPartner(t, project, partner);
    return { owner, organization, project, partner, projectPartner };
  }

  test.each([
    [
      'partner name',
      ({ owner, organization }) =>
        createPartner(t, organization, owner, { codeNumber: 2, name: 'apex builders' }),
      { name: [partnerMessages.name.taken] },
    ],
    [
      'contact email',
      async ({ partner }) => {
        await createPartnerContact(t, partner, { email: 'site@apex.test' });
        return createPartnerContact(t, partner, { email: 'site@apex.test' });
      },
      { 'contact.email': [partnerContactMessages.emailTaken] },
    ],
    [
      'partner on the project',
      ({ project, partner }) => createProjectPartner(t, project, partner),
      { partnerId: [partnerMessages.partnerId.alreadyOnProject] },
    ],
    [
      'contact assigned',
      async ({ partner, projectPartner }) => {
        const contact = await createPartnerContact(t, partner);
        await createAssignedPerson(t, projectPartner, contact);
        return createAssignedPerson(t, projectPartner, contact);
      },
      { contactId: [partnerContactMessages.contactId.alreadyAssigned] },
    ],
  ])('%s', async (_name, duplicate, fields) => {
    const error = await caught(duplicate(await setUp()));
    expect(error).toBeInstanceOf(UniqueConstraintError);
    const mapped = toDuplicateFieldError(error);
    expect(mapped).toBeInstanceOf(ExpressError);
    expect(mapped).toMatchObject({ code: 'VALIDATION_ERROR', status: 422, fields });
  });

  test('a field can be renamed for one endpoint, and details are kept', async () => {
    const { partner } = await setUp();
    await createPartnerContact(t, partner, { email: 'site@apex.test' });
    const error = await caught(createPartnerContact(t, partner, { email: 'SITE@apex.test' }));
    const mapped = toDuplicateFieldError(error, {
      fields: { uq_partner_contacts_partner_id_email: 'primaryContact.email' },
      details: { existingPartnerId: 1 },
    });
    expect(mapped.fields).toEqual({
      'primaryContact.email': [partnerContactMessages.emailTaken],
    });
    expect(mapped.details).toEqual({ existingPartnerId: 1 });
  });

  test('any other error is returned unchanged', async () => {
    const { owner, organization } = await setUp();
    // The partner code is unique too, but no user can choose it: not a field error.
    const error = await caught(createPartner(t, organization, owner, { codeNumber: 1 }));
    expect(duplicateKeyName(error)).toBe('uq_partners_organization_id_code_number');
    expect(toDuplicateFieldError(error)).toBe(error);
    const other = new Error('boom');
    expect(toDuplicateFieldError(other)).toBe(other);
    expect(duplicateKeyName(other)).toBeNull();
  });
});
