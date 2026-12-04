import { ERROR_CODES } from '@construction/shared';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app.js';
import {
  OrganizationMember,
  RefreshToken,
  sequelize,
  Session,
  User,
} from '../../../models/index.js';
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
const SECOND = 1000;
const HOUR = 60 * 60 * SECOND;
const app = createApp();
const users = createCommittedUsers();
let passwordHash;

beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD);
});
// Only Date is faked, so MySQL and HTTP still work.
const freezeAt = (time) => jest.useFakeTimers({ doNotFake: allTimersExceptDate, now: time });
const allTimersExceptDate = [
  'hrtime',
  'nextTick',
  'performance',
  'queueMicrotask',
  'setImmediate',
  'clearImmediate',
  'setInterval',
  'clearInterval',
  'setTimeout',
  'clearTimeout',
];
afterEach(() => jest.useRealTimers());
afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const addUser = () =>
  createUser(undefined, {
    email: users.email(),
    passwordHash,
    lastName: 'Rao',
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
    emailVerifiedAt: new Date(),
    profileCompletedAt: new Date(),
  });
async function addMembership(user, { lastUsedAt, ...overrides } = {}) {
  const organization = await createOrganization(undefined, user, overrides);
  const role = await findBuiltInRole(undefined, 'Super Administrator');
  await createMembership(undefined, user, organization, role, { lastUsedAt });
  return organization;
}
const readCookie = (res) => res.headers['set-cookie']?.[0];
const readToken = (res) => /^refresh_token=([^;]*)/.exec(readCookie(res))[1];
async function login(user, rememberDevice = false) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: PASSWORD, rememberDevice });
  return { token: readToken(res), accessToken: res.body.data.accessToken };
}
const refresh = (token) => {
  const call = request(app).post('/api/auth/refresh');
  return token === undefined ? call : call.set('Cookie', `refresh_token=${token}`);
};
const findToken = (token) =>
  RefreshToken.findOne({ where: { tokenHash: hashToken(token) }, include: 'session' });
const expectRefused = (res, code = 'SESSION_ENDED') => {
  const { status, message } = ERROR_CODES[code];
  expect(res.status).toBe(status);
  expect(res.body).toEqual({ success: false, error: { code, message } });
  expect(readCookie(res)).toMatch(/^refresh_token=; Path=\/api\/auth; Expires=Thu, 01 Jan 1970/);
};

describe('POST /api/auth/refresh', () => {
  test.each([true, false])(
    'replaces the token and never moves the end (remember: %s)',
    async (rememberDevice) => {
      const user = await addUser();
      const organization = await addMembership(user);
      const { token } = await login(user, rememberDevice);
      const { session: before } = await findToken(token);

      const res = await refresh(token);
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        user: { id: user.id, email: user.email },
        nextStep: null,
        organization: { id: organization.id, role: 'Super Administrator' },
      });
      expect(jwt.decode(res.body.data.accessToken)).toMatchObject({
        sub: String(user.id),
        organizationId: organization.id,
      });

      const next = readToken(res);
      expect(next).not.toBe(token);
      expect((await findToken(token)).replacedAt).toBeInstanceOf(Date);
      const { replacedAt, session } = await findToken(next);
      expect(replacedAt).toBeNull();
      expect(session.get()).toEqual(before.get());

      const cookie = readCookie(res);
      expect(cookie).toMatch(/; Path=\/api\/auth;.*HttpOnly; SameSite=Strict$/);
      expect(/Expires=([^;]+)/.exec(cookie)?.[1]).toBe(
        rememberDevice ? before.expiresAt.toUTCString() : undefined,
      );
      expect((await refresh(next)).status).toBe(200);
    },
  );

  test('works just before the end of the session and not at the end', async () => {
    const { token } = await login(await addUser());
    const { session } = await findToken(token);
    freezeAt(session.expiresAt.getTime() - 1);
    const res = await refresh(token);
    expect(res.status).toBe(200);
    jest.setSystemTime(session.expiresAt);
    expectRefused(await refresh(readToken(res)));
  });

  test('a session without "Remember this device" ends after 24 hours', async () => {
    const start = Date.now();
    const { token } = await login(await addUser());
    const { session } = await findToken(token);
    expect(session.expiresAt.getTime() - start).toBeLessThan(24 * HOUR + 10 * SECOND);
    freezeAt(session.expiresAt.getTime() + HOUR);
    expectRefused(await refresh(token));
  });

  test('an access token never outlives its session', async () => {
    const { token, accessToken } = await login(await addUser());
    const { iat, exp } = jwt.decode(accessToken);
    expect(exp - iat).toBe(15 * 60);

    const { session } = await findToken(token);
    freezeAt(session.expiresAt.getTime() - 90 * SECOND);
    const res = await refresh(token);
    const end = jwt.decode(res.body.data.accessToken).exp * SECOND;
    expect(end).toBeLessThanOrEqual(session.expiresAt.getTime());
    expect(end).toBeGreaterThan(session.expiresAt.getTime() - 2 * SECOND);
  });

  test('a replaced token works for 10 seconds, without a new cookie, then ends the session', async () => {
    const { token } = await login(await addUser());
    const next = readToken(await refresh(token));
    const { replacedAt, sessionId } = await findToken(token);

    freezeAt(replacedAt.getTime() + 10 * SECOND);
    const second = await refresh(token);
    expect(second.status).toBe(200);
    expect(second.body.data.accessToken).toEqual(expect.any(String));
    expect(readCookie(second)).toBeUndefined();
    expect(await RefreshToken.count({ where: { sessionId } })).toBe(2);

    jest.setSystemTime(replacedAt.getTime() + 10 * SECOND + 1);
    expectRefused(await refresh(token));
    expect((await findToken(token)).session.endedAt).toBeInstanceOf(Date);
    expectRefused(await refresh(next)); // also for the one who has the newest token
  });

  test('refreshes at the same moment all succeed and leave one usable token', async () => {
    const { token } = await login(await addUser());
    const results = await Promise.all([refresh(token), refresh(token), refresh(token)]);
    expect(results.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(results.filter(readCookie)).toHaveLength(1);
    const { sessionId } = await findToken(token);
    expect(await RefreshToken.count({ where: { sessionId, replacedAt: null } })).toBe(1);
  });

  test('a blocked user and a user who logged out are refused', async () => {
    const user = await addUser();
    const { token } = await login(user);
    const { token: other } = await login(user);
    await request(app).post('/api/auth/logout').set('Cookie', `refresh_token=${other}`);
    expectRefused(await refresh(other));
    await User.update({ status: 'blocked' }, { where: { id: user.id } });
    expectRefused(await refresh(token));
    expect((await findToken(token)).replacedAt).toBeNull();
  });

  test.each([
    ['no cookie', undefined, 'UNAUTHORIZED'],
    ['an unknown token', 'abc', 'SESSION_ENDED'],
    ['a cookie that is read as JSON', encodeURIComponent('j:{"a":1}'), 'SESSION_ENDED'],
  ])('is refused with %s', async (_name, token, code) => {
    expectRefused(await refresh(token), code);
  });

  describe('active organization', () => {
    test('stays the one of the session, also when another was used later or it is suspended', async () => {
      const user = await addUser();
      const first = await addMembership(user, { lastUsedAt: new Date() });
      const { token } = await login(user);
      await addMembership(user, { lastUsedAt: new Date(Date.now() + HOUR) });
      const res = await refresh(token);
      expect(res.body.data.organization.id).toBe(first.id);
      await first.update({ status: 'suspended' });
      expect((await refresh(readToken(res))).body.data.organization.id).toBe(first.id);
    });

    test('is chosen when the session has none, or the user is no longer a member', async () => {
      const user = await addUser();
      const { token } = await login(user);
      const first = await addMembership(user);
      const res = await refresh(token);
      expect(res.body.data.organization.id).toBe(first.id);
      expect((await findToken(token)).session.organizationId).toBe(first.id);

      await OrganizationMember.destroy({ where: { organizationId: first.id } });
      const second = await addMembership(user);
      const next = await refresh(readToken(res));
      expect(next.body.data.organization.id).toBe(second.id);
    });
  });
});

describe('POST /api/account/logout-all', () => {
  const logoutAll = (accessToken) =>
    request(app).post('/api/account/logout-all').set('Authorization', `Bearer ${accessToken}`);

  test('ends every session of this user and of nobody else', async () => {
    const [user, other] = [await addUser(), await addUser()];
    const [first, second, others] = [await login(user), await login(user), await login(other)];
    await request(app).post('/api/auth/logout').set('Cookie', `refresh_token=${second.token}`);
    const { endedAt } = (await findToken(second.token)).session;

    const res = await logoutAll(first.accessToken);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: null });
    expect(readCookie(res)).toMatch(/^refresh_token=; Path=\/api\/auth;/);
    expect(await Session.count({ where: { userId: user.id, endedAt: null } })).toBe(0);
    expect((await findToken(second.token)).session.endedAt).toEqual(endedAt);
    expectRefused(await refresh(first.token));
    expect((await refresh(others.token)).status).toBe(200);
  });

  test('needs a login', async () => {
    const res = await logoutAll('wrong');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
