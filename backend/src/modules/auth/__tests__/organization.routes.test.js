import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  authMessages,
  commonMessages,
  ERROR_CODES,
  organizationMessages,
  PERMISSIONS,
} from '@construction/shared';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { env } from '../../../config/env.js';
import { Organization, OrganizationMember, sequelize } from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import {
  createMembership,
  createOrganization,
  createUser,
  findBuiltInRole,
} from '../../../test/factories.js';
import { signAccessToken } from '../../../utils/jwt.js';
import * as organizationRepository from '../organization.repository.js';

const MINUTE = 60 * 1000;
const MAX_BYTES = 5 * 1024 * 1024;
const app = createApp();
const users = createCommittedUsers();

afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const png = (size = 64, contentType = 'image/png') => {
  const buffer = Buffer.alloc(size);
  Buffer.from(PNG).copy(buffer);
  return { buffer, options: { filename: 'logo.png', contentType } };
};
const FIELDS = {
  name: 'Acme Technologies Inc.',
  type: 'company',
  businessEmail: 'Contact@Acme.test',
  contactPhoneCountry: 'US',
  contactPhoneNumber: '(555) 019-2834',
  website: 'https://www.acmetech.test',
  country: 'US',
  state: 'California',
  city: 'San Francisco',
  streetAddress: 'Suite 400, 100 Montgomery Street',
};

const addUser = (changes) =>
  createUser(undefined, {
    email: users.email(),
    firstName: 'Shivam',
    lastName: 'Gawali',
    phoneCountry: 'IN',
    phoneNumber: '9123456780',
    emailVerifiedAt: new Date(),
    profileCompletedAt: new Date(),
    ...changes,
  });
const latestExpiry = () => new Date(Date.now() + 60 * MINUTE);
const tokenOf = (user, organizationId) =>
  signAccessToken({ userId: user.id, organizationId, latestExpiry: latestExpiry() });
function create(user, fields = FIELDS, { logo, token = tokenOf(user) } = {}) {
  const call = request(app).post('/api/organizations').set('Authorization', `Bearer ${token}`);
  for (const [name, value] of Object.entries(fields)) call.field(name, value);
  if (logo) call.attach('logo', logo.buffer, logo.options);
  return call;
}
const readLogo = (token) =>
  request(app)
    .get('/api/organizations/current/logo')
    .set('Authorization', `Bearer ${token}`)
    .buffer(true)
    .parse((res, done) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    });
const listUploads = () =>
  existsSync(env.UPLOAD_DIR) ? readdirSync(path.resolve(env.UPLOAD_DIR)) : [];
async function expectNoNewFiles(before) {
  for (let i = 0; i < 50 && listUploads().length > before.length; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  expect(listUploads().filter((file) => !before.includes(file))).toEqual([]);
}
const countOwned = (user) => Organization.count({ where: { ownerId: user.id } });
const errorBody = (code, fields) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message, ...(fields && { fields }) },
});

describe('POST /api/organizations', () => {
  test('creates the organization and the owner membership, and switches the session', async () => {
    const user = await addUser();
    const before = Date.now();
    const res = await create(user);

    expect(res.status).toBe(201);
    const { organization, session } = res.body.data;
    expect(organization).toEqual({
      id: expect.any(Number),
      publicId: `ORG-${String(organization.id).padStart(6, '0')}`,
      name: 'Acme Technologies Inc.',
      type: 'company',
      status: 'active',
      businessEmail: 'contact@acme.test',
      ownerName: 'Shivam Gawali',
      logoPath: null,
      role: 'Super Administrator',
      createdAt: expect.any(String),
    });
    expect(session).toMatchObject({
      nextStep: null,
      organization: {
        id: organization.id,
        publicId: organization.publicId,
        role: 'Super Administrator',
      },
    });
    expect(session.permissions).toEqual(Object.values(PERMISSIONS).sort());

    const claims = jwt.decode(session.accessToken);
    expect(claims.organizationId).toBe(organization.id);
    expect(claims.exp).toBeLessThanOrEqual(jwt.decode(tokenOf(user)).exp);
    expect(claims.exp * 1000).toBeLessThanOrEqual(latestExpiry().getTime());

    const saved = await Organization.findByPk(organization.id);
    expect(saved).toMatchObject({
      ownerId: user.id,
      contactPhoneNumber: '5550192834',
      website: 'https://www.acmetech.test',
      logoFile: null,
    });
    const membership = await OrganizationMember.findOne({ where: { userId: user.id } });
    expect(membership.organizationId).toBe(organization.id);
    expect(membership.lastUsedAt.getTime()).toBeGreaterThanOrEqual(before - 1000);

    // The new token works for the organization at once.
    const logo = await readLogo(session.accessToken);
    expect(logo.status).toBe(404);
    expect(JSON.parse(logo.body.toString()).error.code).toBe('NOT_FOUND');
  });

  test('the website is optional', async () => {
    const user = await addUser();
    const res = await create(user, { ...FIELDS, website: '' });
    expect(res.status).toBe(201);
    expect((await Organization.findByPk(res.body.data.organization.id)).website).toBeNull();
  });

  test('a second organization, also from a double click, gives 409 and one exists', async () => {
    const user = await addUser();
    const results = await Promise.all([create(user), create(user), create(user)]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409, 409]);
    expect(results.find(({ status }) => status === 409).body).toEqual(
      errorBody('ORGANIZATION_EXISTS'),
    );
    expect(await countOwned(user)).toBe(1);
    expect((await create(user)).status).toBe(409);
  });

  test('a member of another organization cannot create one either', async () => {
    const user = await addUser();
    const owner = await addUser();
    const organization = await createOrganization(undefined, owner);
    await createMembership(
      undefined,
      user,
      organization,
      await findBuiltInRole(undefined, 'Member'),
    );
    expect((await create(user, FIELDS, { token: tokenOf(user, organization.id) })).status).toBe(
      409,
    );
  });

  test('nothing is saved when the membership cannot be saved', async () => {
    const user = await addUser();
    const before = listUploads();
    jest.spyOn(organizationRepository, 'createMembership').mockRejectedValueOnce(new Error('down'));
    const res = await create(user, FIELDS, { logo: png() });
    expect(res.status).toBe(500);
    expect(await countOwned(user)).toBe(0);
    await expectNoNewFiles(before);
  });

  describe('logo', () => {
    test('is stored, and only members of the organization can read it', async () => {
      const user = await addUser();
      const logo = png(128);
      const res = await create(user, FIELDS, { logo });
      const { organization, session } = res.body.data;
      const saved = await Organization.findByPk(organization.id);
      expect(saved.logoFile).toMatch(/^[0-9a-f-]{36}\.png$/);
      expect(organization.logoPath).toBe(`/organizations/current/logo?v=${saved.logoFile}`);
      expect(session.organization.logoPath).toBe(organization.logoPath);

      const read = await readLogo(session.accessToken);
      expect(read.status).toBe(200);
      expect(read.headers['content-type']).toBe('image/png');
      expect(read.headers['x-content-type-options']).toBe('nosniff');
      expect(Buffer.compare(read.body, logo.buffer)).toBe(0);

      // Someone else, even with a token that names this organization, is refused.
      const stranger = await addUser();
      const refused = await readLogo(tokenOf(stranger, organization.id));
      expect(refused.status).toBe(403);
      expect(JSON.parse(refused.body.toString()).error.code).toBe('ORGANIZATION_REQUIRED');

      // A member of the organization can read it.
      const member = await addUser();
      await createMembership(undefined, member, saved, await findBuiltInRole(undefined, 'Member'));
      expect((await readLogo(tokenOf(member, organization.id))).status).toBe(200);

      await saved.update({ status: 'suspended' });
      const suspended = await readLogo(session.accessToken);
      expect(JSON.parse(suspended.body.toString()).error.code).toBe('ORGANIZATION_SUSPENDED');
    });

    test.each([
      [
        'an SVG',
        {
          buffer: Buffer.from('<svg/>'),
          options: { filename: 'a.svg', contentType: 'image/svg+xml' },
        },
        commonMessages.image.invalidType,
      ],
      [
        'a text file that claims to be a PNG',
        { buffer: Buffer.from('hello'), options: { filename: 'a.png', contentType: 'image/png' } },
        commonMessages.image.invalidType,
      ],
      ['a file one byte over 5 MB', png(MAX_BYTES + 1), commonMessages.image.tooLarge],
    ])('refuses %s with the shared message and saves nothing', async (_name, logo, message) => {
      const user = await addUser();
      const before = listUploads();
      const res = await create(user, FIELDS, { logo });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { logo: [message] }));
      expect(await countOwned(user)).toBe(0);
      await expectNoNewFiles(before);
    });

    test('accepts exactly 5 MB', async () => {
      expect((await create(await addUser(), FIELDS, { logo: png(MAX_BYTES) })).status).toBe(201);
    });
  });

  describe('validation: the same shared messages as the form', () => {
    const om = organizationMessages;
    test.each([
      ['name', '', om.name.required],
      ['name', 'a'.repeat(151), om.name.max],
      ['type', '', om.type.invalid],
      ['type', 'club', om.type.invalid],
      ['businessEmail', '', authMessages.email.required],
      ['businessEmail', 'not-an-email', authMessages.email.invalid],
      ['contactPhoneCountry', 'XX', authMessages.phoneCountry.invalid],
      ['contactPhoneNumber', '', authMessages.phoneNumber.required],
      ['contactPhoneNumber', '12ab', authMessages.phoneNumber.invalid],
      ['website', 'www.acme.test', om.website.invalid],
      ['website', 'ftp://acme.test', om.website.invalid],
      ['website', `https://${'a'.repeat(250)}.test`, om.website.max],
      ['country', '', om.country.invalid],
      ['country', 'XX', om.country.invalid],
      ['state', '', om.state.required],
      ['state', 'a'.repeat(101), om.state.max],
      ['city', ' ', om.city.required],
      ['city', 'a'.repeat(101), om.city.max],
      ['streetAddress', '', om.streetAddress.required],
      ['streetAddress', 'a'.repeat(256), om.streetAddress.max],
      ['ownerId', '1', commonMessages.unknownField],
      ['status', 'active', commonMessages.unknownField],
      ['role', 'Super Administrator', commonMessages.unknownField],
    ])('%s = %j', async (field, value, message) => {
      const user = await addUser();
      const res = await create(user, { ...FIELDS, [field]: value });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
      expect(await countOwned(user)).toBe(0);
    });
  });

  test.each([
    ['an unverified user', { emailVerifiedAt: null }, 'EMAIL_NOT_VERIFIED'],
    [
      'an unverified user without a profile',
      { emailVerifiedAt: null, profileCompletedAt: null },
      'EMAIL_NOT_VERIFIED',
    ],
    ['a user without a profile', { profileCompletedAt: null }, 'PROFILE_INCOMPLETE'],
  ])('%s gets 403 and no file is kept', async (_name, changes, code) => {
    const user = await addUser(changes);
    const before = listUploads();
    const res = await create(user, FIELDS, { logo: png() });
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody(code));
    await expectNoNewFiles(before);
    expect(await countOwned(user)).toBe(0);
  });

  test('needs a login', async () => {
    expect((await request(app).post('/api/organizations').send(FIELDS)).status).toBe(401);
  });
});

describe('GET /api/organizations/current', () => {
  const readCurrent = (token) =>
    request(app).get('/api/organizations/current').set('Authorization', `Bearer ${token}`);

  test('returns the active organization, with the role of the user who asks', async () => {
    const owner = await addUser({ displayName: 'Shivam G.' });
    const { organization, session } = (await create(owner)).body.data;

    const res = await readCurrent(session.accessToken);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: organization });
    expect(res.body.data.ownerName).toBe('Shivam G.');

    // Another member sees the same organization, with their own role and the owner's name.
    const member = await addUser({ firstName: 'Asha', lastName: 'Patil' });
    const saved = await Organization.findByPk(organization.id);
    await createMembership(undefined, member, saved, await findBuiltInRole(undefined, 'Member'));
    const asMember = await readCurrent(tokenOf(member, organization.id));
    expect(asMember.status).toBe(200);
    expect(asMember.body.data).toEqual({ ...organization, role: 'Member' });
  });

  test('without a membership in the organization of the token, the answer is 403', async () => {
    const owner = await addUser();
    const { organization } = (await create(owner)).body.data;
    const stranger = await addUser();
    for (const token of [tokenOf(stranger), tokenOf(stranger, organization.id)]) {
      const res = await readCurrent(token);
      expect(res.status).toBe(403);
      expect(res.body).toEqual(errorBody('ORGANIZATION_REQUIRED'));
    }
  });

  test('a suspended organization gives 403 ORGANIZATION_SUSPENDED', async () => {
    const owner = await addUser();
    const { organization, session } = (await create(owner)).body.data;
    await Organization.update({ status: 'suspended' }, { where: { id: organization.id } });
    const res = await readCurrent(session.accessToken);
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody('ORGANIZATION_SUSPENDED'));
  });

  test.each([
    ['an unverified user', { emailVerifiedAt: null }, 403, 'EMAIL_NOT_VERIFIED'],
    ['a blocked user', { status: 'blocked' }, 401, 'UNAUTHORIZED'],
  ])('%s is refused', async (_name, changes, status, code) => {
    const owner = await addUser();
    const { session } = (await create(owner)).body.data;
    await owner.update(changes);
    const res = await readCurrent(session.accessToken);
    expect(res.status).toBe(status);
    expect(res.body.error.code).toBe(code);
  });

  test('needs a login', async () => {
    expect((await request(app).get('/api/organizations/current')).status).toBe(401);
  });
});
