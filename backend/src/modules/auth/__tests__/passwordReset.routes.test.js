import { authMessages, commonMessages, ERROR_CODES } from '@construction/shared';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { PasswordReset, sequelize, Session, User } from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import { createPasswordReset, createUser } from '../../../test/factories.js';
import { waitForMails } from '../../../test/mail.js';
import * as mailer from '../../../utils/mailer.js';
import { comparePassword, hashPassword } from '../../../utils/password.js';
import { createToken, hashToken } from '../../../utils/tokens.js';

const PASSWORD = 'building1';
const NEW_PASSWORD = 'tower2026';
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const app = createApp();
app.set('trust proxy', 1); // so that each test has its own IP address
const users = createCommittedUsers();
let ip = 0;

beforeEach(() => {
  ip += 1;
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});
afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

// Only Date is faked, so MySQL and HTTP still work.
const freezeAt = (time) =>
  jest.useFakeTimers({
    now: time,
    doNotFake: [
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
    ],
  });
const ago = (milliseconds) => new Date(Date.now() - milliseconds);
const post = (path, body) =>
  request(app).post(`/api/auth/${path}`).set('X-Forwarded-For', `10.2.0.${ip}`).send(body);
const forgot = (email) => post('password/forgot', { email });
const checkLink = (token) => post('password/check-link', { token });
const reset = (token, password = NEW_PASSWORD, confirmPassword = password) =>
  post('password/reset', { token, password, confirmPassword });
const login = (email, password) => post('login', { email, password, rememberDevice: true });
const readCookie = (res) => /^(refresh_token=[^;]+)/.exec(res.headers['set-cookie']?.[0])?.[1];
const errorBody = (code, { message = ERROR_CODES[code].message, fields } = {}) => ({
  success: false,
  error: { code, message, ...(fields && { fields }) },
});
const LINK_INVALID = errorBody('RESET_LINK_INVALID');
const readToken = (mail) => /\/reset-password\?token=([A-Za-z0-9_-]{43})$/m.exec(mail.text)[1];

const addUser = async (changes) =>
  createUser(undefined, {
    email: users.email(),
    passwordHash: await hashPassword(PASSWORD),
    emailVerifiedAt: new Date(),
    ...changes,
  });
/** A link that can be used now, with its token. */
const addLink = async (user, changes) => {
  const token = createToken();
  const link = await createPasswordReset(undefined, user, {
    tokenHash: hashToken(token),
    createdAt: ago(2 * MINUTE),
    expiresAt: new Date(Date.now() + 28 * MINUTE),
    ...changes,
  });
  return { token, link };
};
const countLinks = (user) => PasswordReset.count({ where: { userId: user.id } });
const passwordOf = async (user) => (await User.findByPk(user.id)).passwordHash;

describe('POST /api/auth/password/forgot', () => {
  test('emails a link to the web app that works for 30 minutes; only its hash is stored', async () => {
    const user = await addUser({ firstName: 'Asha' });
    const res = await forgot(` ${user.email.toUpperCase()} `);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: null });

    const [mail, ...others] = await waitForMails(user.email);
    expect(others).toEqual([]);
    expect(mail.text).toContain(`http://localhost:5173/reset-password?token=`);
    expect(mail.html).toContain(`http://localhost:5173/reset-password?token=`);
    expect(JSON.stringify(mail)).not.toContain('Asha'); // nothing that a person typed
    const token = readToken(mail);
    const [link, ...more] = await PasswordReset.findAll({ where: { userId: user.id } });
    expect(more).toEqual([]);
    expect(link.tokenHash).toBe(hashToken(token));
    expect(JSON.stringify(link)).not.toContain(token);
    expect(link.usedAt).toBeNull();
    expect(link.expiresAt - link.createdAt).toBe(30 * MINUTE);
  });

  test('the reply is the same for an unknown, blocked and unverified address', async () => {
    const known = await addUser();
    const blocked = await addUser({ status: 'blocked' });
    const unverified = await addUser({ emailVerifiedAt: null });
    const unknown = users.email();
    const replies = [];
    for (const email of [known.email, blocked.email, unverified.email, unknown]) {
      const { status, body, headers } = await forgot(email);
      replies.push({ status, body, cookie: headers['set-cookie'] });
    }
    expect(new Set(replies.map((reply) => JSON.stringify(reply))).size).toBe(1);
    expect(replies[0]).toEqual({ status: 200, body: { success: true, data: null } });

    // Only the active accounts get a link.
    expect(await waitForMails(unverified.email)).toHaveLength(1);
    expect(await waitForMails(known.email)).toHaveLength(1);
    expect(await countLinks(blocked)).toBe(0);
    await Promise.all(
      [blocked.email, unknown].map((email) =>
        expect(waitForMails(email)).rejects.toThrow('0 of 1'),
      ),
    );
  });

  test('does not wait for the email, and sends it after the link is saved', async () => {
    const user = await addUser();
    let linksWhenSent;
    const send = jest.spyOn(mailer, 'sendInBackground').mockImplementation(() => {
      linksWhenSent = countLinks(user); // read by another connection: only what was committed
      return new Promise(() => {}); // a mail server that never answers
    });
    const res = await forgot(user.email);
    expect(res.status).toBe(200);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: user.email }));
    expect(await linksWhenSent).toBe(1);
  });

  test('a second request within 60 seconds sends no second email, with the same reply', async () => {
    const start = Date.now();
    freezeAt(start);
    const user = await addUser();
    const first = await forgot(user.email);
    jest.setSystemTime(start + MINUTE - 1);
    const second = await forgot(user.email);
    expect(second.status).toBe(first.status);
    expect(second.body).toEqual(first.body);
    expect(second.headers['retry-after']).toBeUndefined();
    expect(await countLinks(user)).toBe(1);

    jest.setSystemTime(start + MINUTE);
    expect((await forgot(user.email)).status).toBe(200);
    expect(await countLinks(user)).toBe(2);
    expect(await waitForMails(user.email, 2)).toHaveLength(2);
  });

  test('several requests at the same moment send one email', async () => {
    const user = await addUser();
    const results = await Promise.all([1, 2, 3].map(() => forgot(user.email)));
    expect(results.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(await countLinks(user)).toBe(1);
    expect(await waitForMails(user.email)).toHaveLength(1);
  });

  test('the 21st request from an IP address within an hour is refused', async () => {
    for (let i = 0; i < 20; i += 1) expect((await forgot(users.email())).status).toBe(200);
    expect((await forgot('asha')).status).toBe(422); // mistakes do not count
    const res = await forgot(users.email());
    expect(res.status).toBe(429);
    expect(res.body).toEqual(errorBody('TOO_MANY_REQUESTS'));
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(59 * 60);
    expect(Number(res.headers['retry-after'])).toBeLessThanOrEqual(60 * 60);
  });

  test.each([
    [{ email: '' }, { email: [authMessages.email.required] }],
    [{}, { email: [authMessages.email.required] }],
    [{ email: 'asha' }, { email: [authMessages.email.invalid] }],
    [{ email: 'a@x.in', name: 'Asha' }, { name: [commonMessages.unknownField] }],
  ])('rejects %j with the shared message', async (body, fields) => {
    const res = await post('password/forgot', body);
    expect(res.status).toBe(422);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { fields }));
  });
});

describe('POST /api/auth/password/check-link', () => {
  test('an open link is accepted, and checking does not use it', async () => {
    const user = await addUser();
    const { token, link } = await addLink(user);
    for (let i = 0; i < 2; i += 1) {
      const res = await checkLink(token);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true, data: null });
    }
    expect((await link.reload()).usedAt).toBeNull();
  });

  test('an unknown, used or expired link, or one of a blocked user, is refused', async () => {
    const user = await addUser();
    const blocked = await addUser({ status: 'blocked' });
    const tokens = [
      createToken(),
      (await addLink(user, { usedAt: ago(SECOND) })).token,
      (await addLink(user, { expiresAt: ago(SECOND) })).token,
      (await addLink(blocked)).token,
    ];
    for (const token of tokens) {
      const res = await checkLink(token);
      expect(res.status).toBe(400);
      expect(res.body).toEqual(LINK_INVALID);
    }
  });

  test('the link works for 30 minutes, and not at exactly 30', async () => {
    const start = Date.now();
    freezeAt(start);
    const user = await addUser();
    await forgot(user.email);
    const token = readToken((await waitForMails(user.email))[0]);
    jest.setSystemTime(start + 30 * MINUTE - 1);
    expect((await checkLink(token)).status).toBe(200);
    jest.setSystemTime(start + 30 * MINUTE);
    expect((await checkLink(token)).body).toEqual(LINK_INVALID);
    expect((await reset(token)).body).toEqual(LINK_INVALID);
    expect(await comparePassword(PASSWORD, await passwordOf(user))).toBe(true);
  });

  test.each([
    [{}],
    [{ token: '' }],
    [{ token: 'short' }],
    [{ token: `${'a'.repeat(42)}=` }],
    [{ token: 12 }],
  ])('a token in a wrong form (%j) gets the link message on "token"', async (body) => {
    const res = await post('password/check-link', body);
    expect(res.status).toBe(422);
    expect(res.body).toEqual(
      errorBody('VALIDATION_ERROR', {
        fields: { token: [ERROR_CODES.RESET_LINK_INVALID.message] },
      }),
    );
  });
});

describe('POST /api/auth/password/reset', () => {
  test('sets the new password, ends every session and closes every other link', async () => {
    const user = await addUser();
    const sessions = [await login(user.email, PASSWORD), await login(user.email, PASSWORD)];
    const other = await addLink(user, { createdAt: ago(5 * MINUTE) });
    await forgot(user.email);
    const token = readToken((await waitForMails(user.email))[0]);

    const res = await reset(token);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: null });
    expect(res.headers['set-cookie']).toBeUndefined();

    expect(await comparePassword(NEW_PASSWORD, await passwordOf(user))).toBe(true);
    expect((await login(user.email, PASSWORD)).status).toBe(401);
    expect((await login(user.email, NEW_PASSWORD)).status).toBe(200);
    for (const session of sessions) {
      const refreshed = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', readCookie(session));
      expect(refreshed.status).toBe(401);
    }
    expect(await Session.count({ where: { userId: user.id, endedAt: null } })).toBe(1); // the new login

    const links = await PasswordReset.findAll({ where: { userId: user.id } });
    expect(links.every(({ usedAt }) => usedAt !== null)).toBe(true);
    expect((await reset(token)).body).toEqual(LINK_INVALID); // works once
    expect((await checkLink(other.token)).body).toEqual(LINK_INVALID);
  });

  test('an unverified user can reset, and stays unverified', async () => {
    const user = await addUser({ emailVerifiedAt: null });
    const { token } = await addLink(user);
    expect((await reset(token)).status).toBe(200);
    expect((await User.findByPk(user.id)).emailVerifiedAt).toBeNull();
    const res = await login(user.email, NEW_PASSWORD);
    expect(res.body.data.nextStep).toBe('verify_email');
  });

  test('the same link used twice at the same moment works once', async () => {
    const user = await addUser();
    const { token } = await addLink(user);
    const results = await Promise.all([reset(token, 'first1234'), reset(token, 'second1234')]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 400]);
    const winner = results[0].status === 200 ? 'first1234' : 'second1234';
    expect(await comparePassword(winner, await passwordOf(user))).toBe(true);
  });

  test('an unknown, used or expired link, or a blocked user, changes nothing', async () => {
    const user = await addUser();
    const blocked = await addUser({ status: 'blocked' });
    const before = await passwordOf(user);
    const cases = [
      [user, createToken()],
      [user, (await addLink(user, { usedAt: ago(SECOND) })).token],
      [user, (await addLink(user, { expiresAt: ago(SECOND) })).token],
      [blocked, (await addLink(blocked)).token],
    ];
    for (const [owner, token] of cases) {
      const res = await reset(token);
      expect(res.status).toBe(400);
      expect(res.body).toEqual(LINK_INVALID);
      expect(await comparePassword(PASSWORD, await passwordOf(owner))).toBe(true);
    }
    expect(await passwordOf(user)).toBe(before);
  });

  test('a user blocked while the reset waits is refused', async () => {
    const user = await addUser();
    const { token } = await addLink(user);
    const transaction = await sequelize.transaction();
    await User.update({ status: 'blocked' }, { where: { id: user.id }, transaction });
    const waiting = reset(token).then((res) => res);
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await transaction.commit();
    expect((await waiting).body).toEqual(LINK_INVALID);
    expect(await comparePassword(PASSWORD, await passwordOf(user))).toBe(true);
  });

  test('the 21st check or reset from an IP address within 15 minutes is refused', async () => {
    const user = await addUser();
    for (let i = 0; i < 10; i += 1) expect((await checkLink(createToken())).status).toBe(400);
    for (let i = 0; i < 10; i += 1) expect((await reset(createToken())).status).toBe(400);
    expect((await reset('short')).status).toBe(422); // mistakes do not count
    const { token } = await addLink(user);
    for (const res of [await reset(token), await checkLink(token)]) {
      expect(res.status).toBe(429);
      expect(res.body).toEqual(errorBody('TOO_MANY_REQUESTS'));
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(14 * 60);
      expect(Number(res.headers['retry-after'])).toBeLessThanOrEqual(15 * 60);
    }
    expect(await comparePassword(PASSWORD, await passwordOf(user))).toBe(true);
  });

  test.each([
    [
      { password: '', confirmPassword: '' },
      {
        password: [authMessages.password.required],
        confirmPassword: [authMessages.confirmPassword.required],
      },
    ],
    [{ password: 'abc1', confirmPassword: 'abc1' }, { password: [authMessages.password.min] }],
    [
      { password: 'abcdefgh', confirmPassword: 'abcdefgh' },
      { password: [authMessages.password.letterAndNumber] },
    ],
    [
      { password: `a1${'é'.repeat(36)}`, confirmPassword: `a1${'é'.repeat(36)}` },
      { password: [authMessages.password.max] },
    ],
    [{ confirmPassword: 'other' }, { confirmPassword: [authMessages.confirmPassword.mismatch] }],
    [{ token: 'short' }, { token: [ERROR_CODES.RESET_LINK_INVALID.message] }],
    [{ email: 'a@x.in' }, { email: [commonMessages.unknownField] }],
  ])('rejects %j with the shared message, and keeps the link', async (changes, fields) => {
    const user = await addUser();
    const { token, link } = await addLink(user);
    const body = { token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD, ...changes };
    const res = await post('password/reset', body);
    expect(res.status).toBe(422);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { fields }));
    expect((await link.reload()).usedAt).toBeNull();
  });
});
