import { authMessages, ERROR_CODES } from '@construction/shared';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { EmailVerificationCode, sequelize, User } from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import { createUser, createVerificationCode } from '../../../test/factories.js';
import { readCode, waitForMails } from '../../../test/mail.js';
import { signAccessToken } from '../../../utils/jwt.js';
import { hashCode } from '../../../utils/tokens.js';

const CODE = '012345';
const WRONG = '999999';
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const app = createApp();
const users = createCommittedUsers();
const { wrong, expired, noAttemptsLeft } = authMessages.code;

afterEach(() => jest.useRealTimers());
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
const addUser = (changes) => createUser(undefined, { email: users.email(), ...changes });
const addCode = (user, { code = CODE, ...changes } = {}) =>
  createVerificationCode(undefined, user, {
    codeHash: hashCode(code),
    createdAt: ago(2 * MINUTE),
    expiresAt: new Date(Date.now() + 8 * MINUTE),
    ...changes,
  });
const post = (path, user, body, latestExpiry = new Date(Date.now() + 60 * MINUTE)) =>
  request(app)
    .post(`/api/account/email/${path}`)
    .set('Authorization', `Bearer ${signAccessToken({ userId: user.id, latestExpiry })}`)
    .send(body);
const verify = (user, code = CODE) => post('verify', user, { code });
const resend = (user) => post('resend', user);
const isVerified = async ({ id }) => (await User.findByPk(id)).emailVerifiedAt !== null;
const expectCodeError = (res, message) => {
  expect(res.status).toBe(422);
  expect(res.body.error).toEqual({
    code: 'VALIDATION_ERROR',
    message: ERROR_CODES.VALIDATION_ERROR.message,
    fields: { code: [message] },
  });
};

describe('POST /api/account/email/verify', () => {
  test('the right code verifies the email and returns the next step', async () => {
    const user = await addUser();
    await addCode(user);
    const res = await verify(user);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      accessToken: expect.any(String),
      user: { id: user.id, email: user.email },
      nextStep: 'profile',
      organization: null,
      permissions: [],
    });
    expect(res.body.data).not.toHaveProperty('resendInSeconds');
    expect(res.headers).not.toHaveProperty('set-cookie');
    expect(await isVerified(user)).toBe(true);
  });

  test('the new access token ends when the old one does', async () => {
    const user = await addUser();
    await addCode(user);
    const end = Math.floor(Date.now() / SECOND) + 100;
    const res = await post('verify', user, { code: CODE }, new Date(end * SECOND + 999));
    const { exp } = jwt.decode(res.body.data.accessToken);
    expect(exp).toBeLessThanOrEqual(end);
    expect(exp).toBeGreaterThan(end - 5);
  });

  test('works until the last moment, and not after exactly 10 minutes', async () => {
    const start = Date.now();
    freezeAt(start);
    const user = await addUser();
    expect((await resend(user)).status).toBe(200);
    const code = readCode((await waitForMails(user.email))[0]);
    jest.setSystemTime(start + 10 * MINUTE);
    expectCodeError(await verify(user, code), expired);
    expect(await isVerified(user)).toBe(false);
    jest.setSystemTime(start + 10 * MINUTE - 1);
    expect((await verify(user, code)).status).toBe(200);
  });

  test('five wrong attempts use the code up, also for the right code', async () => {
    const user = await addUser();
    const code = await addCode(user);
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      expectCodeError(await verify(user, WRONG), wrong);
    }
    expect((await code.reload()).failedAttempts).toBe(4);
    expectCodeError(await verify(user, WRONG), noAttemptsLeft);
    expectCodeError(await verify(user), noAttemptsLeft);
    expect((await code.reload()).failedAttempts).toBe(5);
    expect(await isVerified(user)).toBe(false);
  });

  test('the right code still works after four wrong attempts', async () => {
    const user = await addUser();
    await addCode(user, { failedAttempts: 4 });
    expect((await verify(user)).status).toBe(200);
  });

  test('guesses at the same time cannot pass the limit', async () => {
    const user = await addUser();
    const code = await addCode(user);
    const guesses = await Promise.all(Array.from({ length: 8 }, () => verify(user, WRONG)));
    const messages = guesses.map(({ body }) => body.error.fields.code[0]);
    expect(messages.filter((message) => message === wrong)).toHaveLength(4);
    expect(messages.filter((message) => message === noAttemptsLeft)).toHaveLength(4);
    expect((await code.reload()).failedAttempts).toBe(5);
  });

  test('only the newest code works', async () => {
    const user = await addUser();
    await addCode(user);
    await addCode(user, { code: '555555' });
    expectCodeError(await verify(user), wrong);
    expect((await verify(user, '555555')).status).toBe(200);
  });

  test('a code for another address or another user does not work', async () => {
    const [user, other] = [await addUser(), await addUser()];
    await addCode({ id: user.id, email: users.email() });
    expectCodeError(await verify(user), expired);
    expectCodeError(await verify(other), expired); // has no code at all
    expect(await isVerified(user)).toBe(false);
  });

  test.each([
    ['missing', undefined, authMessages.code.required],
    ['empty', '', authMessages.code.required],
    ['of 5 digits', '12345', authMessages.code.invalid],
    ['of letters', 'abcdef', authMessages.code.invalid],
  ])('a code that is %s is refused and is not an attempt', async (_name, code, message) => {
    const user = await addUser();
    const stored = await addCode(user);
    expectCodeError(await post('verify', user, { code }), message);
    expect((await stored.reload()).failedAttempts).toBe(0);
  });
});

describe('POST /api/account/email/resend', () => {
  test('emails a new code that replaces the old one', async () => {
    const user = await addUser();
    await addCode(user);
    const res = await resend(user);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { resendInSeconds: 60 } });
    const code = readCode((await waitForMails(user.email))[0]);
    if (code !== CODE) expectCodeError(await verify(user), wrong);
    expect((await verify(user, code)).status).toBe(200);
  });

  test('is refused until exactly 60 seconds have passed', async () => {
    const start = Math.floor(Date.now() / SECOND) * SECOND;
    freezeAt(start);
    const user = await addUser();
    expect((await resend(user)).status).toBe(200);
    jest.setSystemTime(start + MINUTE - SECOND);
    const res = await resend(user);
    expect(res.status).toBe(429);
    expect(res.headers['retry-after']).toBe('1');
    expect(res.body.error).toEqual({
      code: 'TOO_MANY_REQUESTS',
      message: authMessages.waitForCode,
    });
    jest.setSystemTime(start + MINUTE);
    expect((await resend(user)).status).toBe(200);
  });

  test('is refused after 5 codes in an hour, and says when it works again', async () => {
    freezeAt(Date.now());
    const user = await addUser();
    for (const minutes of [50, 40, 30, 20, 10]) {
      await addCode(user, { createdAt: ago(minutes * MINUTE) });
    }
    const res = await resend(user);
    expect(res.status).toBe(429);
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(9 * 60);
    expect(Number(res.headers['retry-after'])).toBeLessThanOrEqual(10 * 60);
    expect(res.body.error.message).toBe(authMessages.tooManyCodes);
    expect(await EmailVerificationCode.count({ where: { userId: user.id } })).toBe(5);
  });

  test('two clicks at the same time send one code', async () => {
    const user = await addUser();
    const statuses = (await Promise.all([resend(user), resend(user)])).map(({ status }) => status);
    expect(statuses.sort()).toEqual([200, 429]);
    expect(await EmailVerificationCode.count({ where: { userId: user.id } })).toBe(1);
  });
});

describe.each([
  ['verify', { code: CODE }],
  ['resend', undefined],
])('POST /api/account/email/%s', (path, body) => {
  test('a verified user gets 409', async () => {
    const user = await addUser({ emailVerifiedAt: new Date() });
    await addCode(user);
    const res = await post(path, user, body);
    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'EMAIL_ALREADY_VERIFIED',
      message: ERROR_CODES.EMAIL_ALREADY_VERIFIED.message,
    });
  });

  test('needs a login', async () => {
    const res = await request(app).post(`/api/account/email/${path}`).send(body);
    expect(res.status).toBe(401);
  });

  test.each([
    ['blocked', (user, transaction) => user.update({ status: 'blocked' }, { transaction })],
    ['deleted', (user, transaction) => user.destroy({ transaction })],
  ])('a user who is %s while the request waits gets 401', async (_name, change) => {
    const user = await addUser();
    await addCode(user);
    const transaction = await sequelize.transaction();
    await change(user, transaction);
    const waiting = post(path, user, body).then((res) => res);
    await new Promise((resolve) => {
      setTimeout(resolve, 300); // past the check in authenticate, now at the lock
    });
    await transaction.commit();
    expect((await waiting).status).toBe(401);
  });
});
