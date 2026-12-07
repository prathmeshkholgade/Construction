import { authMessages, commonMessages, ERROR_CODES, PERMISSIONS } from '@construction/shared';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { RefreshToken, sequelize, Session, User } from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import {
  createMembership,
  createOrganization,
  createUser,
  findBuiltInRole,
} from '../../../test/factories.js';
import { hashPassword } from '../../../utils/password.js';
import { hashToken } from '../../../utils/tokens.js';

const PASSWORD = 'building1';
const HOUR = 60 * 60 * 1000;
const app = createApp();
const users = createCommittedUsers();
let passwordHash;

beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD);
});
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const addUser = (overrides) =>
  createUser(undefined, {
    email: users.email(),
    passwordHash,
    lastName: 'Rao',
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
    emailVerifiedAt: new Date(),
    profileCompletedAt: new Date(),
    ...overrides,
  });

async function addMembership(
  user,
  { role = 'Super Administrator', lastUsedAt, ...overrides } = {},
) {
  const organization = await createOrganization(undefined, user, overrides);
  await createMembership(undefined, user, organization, await findBuiltInRole(undefined, role), {
    lastUsedAt,
  });
  return organization;
}

const login = (user, body) =>
  request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: PASSWORD, ...body });
const errorBody = (code, fields) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message, ...(fields && { fields }) },
});
const readCookie = (res) => res.headers['set-cookie'][0];
const readToken = (res) => /^refresh_token=([^;]*)/.exec(readCookie(res))[1];
const findSession = async (token) => {
  const row = await RefreshToken.findOne({ where: { tokenHash: hashToken(token) } });
  return Session.findByPk(row.sessionId);
};

describe('POST /api/auth/login', () => {
  test('returns the session object for a member', async () => {
    const user = await addUser({ photoFile: 'a.png', department: 'operations' });
    const organization = await addMembership(user, { role: 'Project Manager', logoFile: 'b.png' });
    const res = await login(user);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        accessToken: expect.any(String),
        user: {
          id: user.id,
          email: user.email,
          firstName: 'Asha',
          lastName: 'Rao',
          displayName: null,
          name: 'Asha Rao',
          phoneCountry: 'IN',
          phoneNumber: '9876543210',
          jobTitle: null,
          department: 'operations',
          photoPath: '/account/photo?v=a.png',
        },
        nextStep: null,
        organization: {
          id: organization.id,
          publicId: `ORG-${String(organization.id).padStart(6, '0')}`,
          name: 'Example Builders',
          logoPath: '/organizations/current/logo?v=b.png',
          role: 'Project Manager',
        },
        permissions: [
          PERMISSIONS.membersView,
          PERMISSIONS.milestonesManage,
          PERMISSIONS.partnersManage,
          PERMISSIONS.planningApprove,
          PERMISSIONS.planningManage,
          PERMISSIONS.projectStructureManage,
          PERMISSIONS.projectsCreate,
          PERMISSIONS.projectsEdit,
          PERMISSIONS.projectsView,
        ],
      },
    });
    const { exp, iat, ...claims } = jwt.decode(res.body.data.accessToken);
    expect(claims).toEqual({ sub: String(user.id), organizationId: organization.id });
    expect(exp - iat).toBe(15 * 60);
  });

  test('the email may have capitals and spaces, and a display name is used as the name', async () => {
    const user = await addUser({ displayName: 'Asha from Pune' });
    const res = await login(user, { email: `  ${user.email.toUpperCase()} ` });
    expect(res.body.data.user.name).toBe('Asha from Pune');
  });

  test.each([
    ['verify_email', { emailVerifiedAt: null, profileCompletedAt: null }],
    ['verify_email', { emailVerifiedAt: null }],
    ['profile', { profileCompletedAt: null }],
    ['organization', {}],
  ])('the next step is %s with %j', async (nextStep, overrides) => {
    const res = await login(await addUser(overrides));
    expect(res.body.data).toMatchObject({ nextStep, organization: null, permissions: [] });
  });

  test('opens the organization used last and remembers it', async () => {
    const user = await addUser();
    await addMembership(user, { name: 'Never opened' });
    const recent = await addMembership(user, {
      name: 'Recent',
      lastUsedAt: new Date('2026-02-02'),
    });
    await addMembership(user, { name: 'Older', lastUsedAt: new Date('2026-02-01') });
    await addMembership(user, { status: 'suspended', lastUsedAt: new Date('2026-02-03') });

    const before = Date.now();
    const res = await login(user);
    expect(res.body.data.organization.id).toBe(recent.id);
    expect((await findSession(readToken(res))).organizationId).toBe(recent.id);
    const [membership] = await recent.getMemberships();
    expect(membership.lastUsedAt.getTime()).toBeGreaterThanOrEqual(before);
  });

  test('someone whose only organization is suspended can log in, without an organization', async () => {
    const user = await addUser();
    await addMembership(user, { status: 'suspended' });
    const res = await login(user);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ nextStep: null, organization: null, permissions: [] });
  });

  test.each([
    [true, 30 * 24 * HOUR],
    [false, 24 * HOUR],
  ])('"Remember this device" %s sets the length of the session', async (rememberDevice, length) => {
    const user = await addUser();
    const before = Date.now();
    const res = await login(user, { rememberDevice });
    const after = Date.now();

    const token = readToken(res);
    expect(token).toMatch(/^[\w-]{43}$/);
    const session = await findSession(token);
    expect(session).toMatchObject({ userId: user.id, rememberDevice, endedAt: null });
    expect(session.expiresAt.getTime()).toBeGreaterThanOrEqual(before + length);
    expect(session.expiresAt.getTime()).toBeLessThanOrEqual(after + length);

    const cookie = readCookie(res);
    expect(cookie).toMatch(/; Path=\/api\/auth;.*HttpOnly; SameSite=Strict$/);
    const expires = /Expires=([^;]+)/.exec(cookie)?.[1];
    // Cookies have whole seconds. Without an end date the browser drops it when it closes.
    expect(expires).toBe(rememberDevice ? session.expiresAt.toUTCString() : undefined);
  });

  test('a wrong password, an unknown email and an account without a password look the same', async () => {
    const compare = jest.spyOn(bcrypt, 'compare');
    const attempts = [
      login(await addUser(), { password: 'building2' }),
      login({ email: users.email() }),
      login(await addUser({ passwordHash: null })),
    ];
    for (const res of await Promise.all(attempts)) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual(errorBody('INVALID_CREDENTIALS'));
      expect(res.headers['set-cookie']).toBeUndefined();
    }
    // The slow comparison runs each time, so the response time is the same too.
    expect(compare).toHaveBeenCalledTimes(3);
  });

  test('a blocked user is told so only with the right password', async () => {
    const user = await addUser({ status: 'blocked' });
    const right = await login(user);
    expect(right.status).toBe(403);
    expect(right.body).toEqual(errorBody('ACCOUNT_BLOCKED'));
    expect(right.headers['set-cookie']).toBeUndefined();
    const wrong = await login(user, { password: 'building2' });
    expect(wrong.body).toEqual(errorBody('INVALID_CREDENTIALS'));
    expect(await Session.count({ where: { userId: user.id } })).toBe(0);
  });

  test.each([
    ['the password was changed', { passwordHash: 'x'.repeat(60) }, 'INVALID_CREDENTIALS'],
    ['the user was blocked', { status: 'blocked' }, 'ACCOUNT_BLOCKED'],
  ])('is refused when %s while it was running', async (_name, changes, code) => {
    const user = await addUser();
    const { compare } = bcrypt;
    jest.spyOn(bcrypt, 'compare').mockImplementationOnce(async (...args) => {
      const matches = await compare(...args);
      await User.update(changes, { where: { id: user.id } });
      return matches;
    });
    expect((await login(user)).body).toEqual(errorBody(code));
    expect(await Session.count({ where: { userId: user.id } })).toBe(0);
  });

  test.each([
    [{ email: '' }, { email: [authMessages.email.required] }],
    [{ email: 'asha' }, { email: [authMessages.email.invalid] }],
    [{ password: '' }, { password: [authMessages.password.required] }],
    [{ rememberDevice: 'maybe' }, { rememberDevice: [authMessages.rememberDevice.invalid] }],
    [{ role: 'admin' }, { role: [commonMessages.unknownField] }],
  ])('rejects %j', async (body, fields) => {
    const res = await login({ email: users.email() }, body);
    expect(res.status).toBe(422);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', fields));
  });
});

describe('POST /api/auth/logout', () => {
  const logout = (cookie) => {
    const call = request(app).post('/api/auth/logout');
    return cookie === undefined ? call : call.set('Cookie', `refresh_token=${cookie}`);
  };

  test('ends this session only, and clears the cookie', async () => {
    const user = await addUser();
    const [first, second] = [readToken(await login(user)), readToken(await login(user))];
    const res = await logout(first);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: null });
    expect(readCookie(res)).toMatch(/^refresh_token=; Path=\/api\/auth; Expires=Thu, 01 Jan 1970/);
    expect((await findSession(first)).endedAt).toBeInstanceOf(Date);
    expect((await findSession(second)).endedAt).toBeNull();
  });

  test('a second logout succeeds and keeps the first end time', async () => {
    const token = readToken(await login(await addUser()));
    await logout(token);
    const { endedAt } = await findSession(token);
    expect((await logout(token)).status).toBe(200);
    expect((await findSession(token)).endedAt).toEqual(endedAt);
  });

  test.each([
    ['no cookie', undefined],
    ['an unknown token', 'abc'],
    ['a cookie that is read as JSON', encodeURIComponent('j:{"a":1}')],
  ])('succeeds with %s', async (_name, cookie) => {
    expect((await logout(cookie)).status).toBe(200);
  });
});
