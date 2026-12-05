import { authMessages, commonMessages, ERROR_CODES } from '@construction/shared';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app.js';
import {
  EmailVerificationCode,
  PasswordReset,
  RefreshToken,
  sequelize,
  Session,
  User,
} from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import {
  createPasswordReset,
  createRefreshToken,
  createSession,
  createUser,
  createVerificationCode,
} from '../../../test/factories.js';
import { readCode, waitForMails } from '../../../test/mail.js';
import { signAccessToken } from '../../../utils/jwt.js';
import { hashCode } from '../../../utils/tokens.js';
import * as authRepository from '../auth.repository.js';

const CODE = '012345';
// 255 characters, one more than the limit, but a valid address otherwise.
const TOO_LONG = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.info`;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const app = createApp();
const users = createCommittedUsers();

afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const ago = (milliseconds) => new Date(Date.now() - milliseconds);
const addUser = (changes) => createUser(undefined, { email: users.email(), ...changes });
// Two minutes old, so the 60 seconds before a new code have passed.
const addCode = (user, { code = CODE, ...changes } = {}) =>
  createVerificationCode(undefined, user, {
    codeHash: hashCode(code),
    createdAt: ago(2 * MINUTE),
    expiresAt: new Date(Date.now() + 8 * MINUTE),
    ...changes,
  });
const tokenOf = (user, latestExpiry = new Date(Date.now() + 60 * MINUTE)) =>
  signAccessToken({ userId: user.id, latestExpiry });
const change = (user, body, latestExpiry) =>
  request(app)
    .patch('/api/account/email')
    .set('Authorization', `Bearer ${tokenOf(user, latestExpiry)}`)
    .send(body);
const verify = (user, code) =>
  request(app)
    .post('/api/account/email/verify')
    .set('Authorization', `Bearer ${tokenOf(user)}`)
    .send({ code });
const reload = ({ id }) => User.findByPk(id);
const countCodes = (where) => EmailVerificationCode.count({ where });
const errorBody = (code, { message = ERROR_CODES[code].message, fields } = {}) => ({
  success: false,
  error: { code, message, ...(fields && { fields }) },
});
const expectTaken = (res) => {
  expect(res.status).toBe(422);
  expect(res.body).toEqual(
    errorBody('VALIDATION_ERROR', { fields: { email: [authMessages.email.taken] } }),
  );
};
/** Nothing of the user changed and no code was added. */
const expectUnchanged = async (user, codes = 1) => {
  expect((await reload(user)).email).toBe(user.email);
  expect(await countCodes({ userId: user.id })).toBe(codes);
};

test('saves the new address, emails a code to it and returns the session', async () => {
  const user = await addUser();
  await addCode(user);
  const email = users.email();
  const res = await change(user, { email: ` ${email.toUpperCase()} ` });
  expect(res.status).toBe(200);
  expect(res.body.data).toMatchObject({
    accessToken: expect.any(String),
    user: { id: user.id, email },
    nextStep: 'verify_email',
    resendInSeconds: 60,
    organization: null,
    permissions: [],
  });
  expect(res.headers).not.toHaveProperty('set-cookie');
  expect(await reload(user)).toMatchObject({ email, emailVerifiedAt: null });

  const [mail, ...others] = await waitForMails(email);
  expect(others).toEqual([]);
  const code = await EmailVerificationCode.findOne({
    where: { userId: user.id },
    order: [['id', 'DESC']],
  });
  expect(code).toMatchObject({ email, codeHash: hashCode(readCode(mail)), failedAttempts: 0 });
  expect(code.expiresAt - code.createdAt).toBe(10 * MINUTE);
  expect((await verify(user, readCode(mail))).status).toBe(200);
});

test('the new access token ends when the old one does', async () => {
  const user = await addUser();
  const end = Math.floor(Date.now() / SECOND) + 100;
  const res = await change(user, { email: users.email() }, new Date(end * SECOND + 999));
  const { exp } = jwt.decode(res.body.data.accessToken);
  expect(exp).toBeLessThanOrEqual(end);
  expect(exp).toBeGreaterThan(end - 5);
});

test('the old code stops working, and open reset links are closed', async () => {
  const user = await addUser();
  await addCode(user);
  const open = await createPasswordReset(undefined, user);
  const used = await createPasswordReset(undefined, user, { usedAt: ago(MINUTE) });
  expect((await change(user, { email: users.email() })).status).toBe(200);
  const res = await verify(user, CODE);
  expect(res.status).toBe(422);
  expect(res.body.error.fields).toEqual({ code: [authMessages.code.wrong] });
  expect((await open.reload()).usedAt).not.toBeNull();
  expect((await used.reload()).usedAt).toEqual(used.usedAt); // not changed
  expect((await reload(user)).emailVerifiedAt).toBeNull();
});

test('the same address again changes nothing and sends a new code, as resend does', async () => {
  const user = await addUser();
  await addCode(user);
  const reset = await createPasswordReset(undefined, user);
  const res = await change(user, { email: user.email.toUpperCase() });
  expect(res.status).toBe(200);
  expect(res.body.data).toMatchObject({ user: { email: user.email }, resendInSeconds: 60 });
  expect((await reload(user)).email).toBe(user.email);
  expect((await reset.reload()).usedAt).toBeNull();
  const code = readCode((await waitForMails(user.email))[0]);
  expect(await countCodes({ userId: user.id })).toBe(2);
  expect((await verify(user, code)).status).toBe(200);
});

test('the same address again is refused within 60 seconds, like resend', async () => {
  const user = await addUser();
  await addCode(user, { createdAt: ago(30 * SECOND) });
  const res = await change(user, { email: user.email });
  expect(res.status).toBe(429);
  expect(res.body).toEqual(errorBody('TOO_MANY_REQUESTS', { message: authMessages.waitForCode }));
  await expectUnchanged(user);
});

describe('an address that another account holds', () => {
  test.each([
    ['verified', { emailVerifiedAt: new Date() }],
    ['blocked', { status: 'blocked' }],
  ])('a %s account is never replaced, and nothing changes', async (_name, changes) => {
    const user = await addUser();
    await addCode(user);
    const holder = await addUser(changes);
    const reset = await createPasswordReset(undefined, user);
    expectTaken(await change(user, { email: holder.email }));
    await expectUnchanged(user);
    expect((await reload(holder)).id).toBe(holder.id);
    expect(await countCodes({ email: holder.email })).toBe(0);
    expect((await reset.reload()).usedAt).toBeNull();
  });

  test('an account that was never verified is replaced, and nothing of it works any more', async () => {
    const user = await addUser();
    const holder = await addUser();
    await addCode(holder);
    await createPasswordReset(undefined, holder);
    const session = await createSession(undefined, holder);
    await createRefreshToken(undefined, session);

    const res = await change(user, { email: holder.email });
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ id: user.id, email: holder.email });
    expect(await reload(holder)).toBeNull();
    expect((await reload(user)).email).toBe(holder.email);
    expect(await Session.count({ where: { userId: holder.id } })).toBe(0);
    expect(await RefreshToken.count({ where: { sessionId: session.id } })).toBe(0);
    expect(await PasswordReset.count({ where: { userId: holder.id } })).toBe(0);
    // Its code is kept for the limits, but belongs to nobody, so it verifies nobody.
    expect(await countCodes({ userId: holder.id })).toBe(0);
    expect(await countCodes({ userId: null, email: holder.email })).toBe(1);
    const withOldToken = await request(app)
      .post('/api/account/email/resend')
      .set('Authorization', `Bearer ${tokenOf(holder)}`);
    expect(withOldToken.status).toBe(401);
    const code = readCode((await waitForMails(holder.email))[0]);
    expect((await verify(user, code)).status).toBe(200);
  });

  test('an account that is verified while the change waits is not replaced', async () => {
    const user = await addUser();
    const holder = await addUser();
    const transaction = await sequelize.transaction();
    await holder.update({ emailVerifiedAt: new Date() }, { transaction });
    const waiting = change(user, { email: holder.email }).then((res) => res);
    await new Promise((resolve) => {
      setTimeout(resolve, 300); // now at the lock of the holder
    });
    await transaction.commit();
    expectTaken(await waiting);
    await expectUnchanged(user, 0);
    expect((await reload(holder)).id).toBe(holder.id);
  });

  test('two users who change to the same new address at the same moment', async () => {
    const [first, second] = [await addUser(), await addUser()];
    const email = users.email();
    const results = await Promise.all([change(first, { email }), change(second, { email })]);
    // The second finds the first, which has just had a code for the address.
    expect(results.map(({ status }) => status).sort()).toEqual([200, 429]);
    expect(await User.count({ where: { email } })).toBe(1);
    expect(await countCodes({ email })).toBe(1);
  });
});

describe('limits on codes', () => {
  test('count the codes of the new address, also of accounts that were replaced', async () => {
    const user = await addUser();
    const email = users.email();
    for (const minutes of [50, 40, 30, 20, 10]) {
      await createVerificationCode(
        undefined,
        { id: null, email },
        { createdAt: ago(minutes * MINUTE) },
      );
    }
    const res = await change(user, { email });
    expect(res.status).toBe(429);
    expect(res.body.error.message).toBe(authMessages.tooManyCodes);
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(9 * 60);
    await expectUnchanged(user, 0);
  });

  test('count the codes of the user, so the address cannot change every second', async () => {
    const user = await addUser();
    await addCode(user, { createdAt: ago(10 * SECOND) });
    const reset = await createPasswordReset(undefined, user);
    const res = await change(user, { email: users.email() });
    expect(res.status).toBe(429);
    expect(res.body.error.message).toBe(authMessages.waitForCode);
    expect(Number(res.headers['retry-after'])).toBe(50);
    await expectUnchanged(user);
    expect((await reset.reload()).usedAt).toBeNull();
  });

  test('a refusal does not replace the account that holds the address', async () => {
    const user = await addUser();
    const holder = await addUser();
    await addCode(holder, { createdAt: ago(10 * SECOND) });
    expect((await change(user, { email: holder.email })).status).toBe(429);
    expect((await reload(holder)).id).toBe(holder.id);
    await expectUnchanged(user, 0);
  });

  test('five changes in an hour, then the sixth is refused', async () => {
    const user = await addUser();
    for (const minutes of [50, 40, 30, 20, 10]) {
      await createVerificationCode(
        undefined,
        { id: user.id, email: users.email() },
        { createdAt: ago(minutes * MINUTE) },
      );
    }
    const res = await change(user, { email: users.email() });
    expect(res.status).toBe(429);
    expect(res.body.error.message).toBe(authMessages.tooManyCodes);
    await expectUnchanged(user, 5);
  });
});

describe('verify and change at the same moment', () => {
  // Both wait for a lock on the user, then run in the order they arrived.
  async function race(first, second) {
    const user = await addUser();
    await addCode(user);
    const email = users.email();
    const requests = { verify: () => verify(user, CODE), change: () => change(user, { email }) };
    const transaction = await sequelize.transaction();
    await authRepository.lockUser(user.id, transaction);
    const one = requests[first]().then((res) => res);
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    const two = requests[second]().then((res) => res);
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await transaction.commit();
    const results = { [first]: await one, [second]: await two };
    const after = await reload(user);
    // Never verified with an address that nobody proved.
    if (after.emailVerifiedAt) expect(after.email).toBe(user.email);
    return { results, after, email };
  }

  test('verify first: the old address is verified and the change gets 409', async () => {
    const { results, after } = await race('verify', 'change');
    expect(results.verify.status).toBe(200);
    expect(results.change.status).toBe(409);
    expect(after.emailVerifiedAt).not.toBeNull();
  });

  test('change first: the old code no longer verifies', async () => {
    const { results, after, email } = await race('change', 'verify');
    expect(results.change.status).toBe(200);
    expect(results.verify.status).toBe(422);
    expect(after).toMatchObject({ email, emailVerifiedAt: null });
  });

  test('the change repeats the rule, so a user verified in between is not changed', async () => {
    const user = await addUser();
    // As if the user had been verified after the lock: the update must find no row.
    const lock = jest.spyOn(authRepository, 'lockUser').mockImplementationOnce(async (id, t) => {
      const locked = await User.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
      await User.update({ emailVerifiedAt: new Date() }, { where: { id }, transaction: t });
      return locked;
    });
    const res = await change(user, { email: users.email() });
    lock.mockRestore();
    expect(res.status).toBe(409);
    expect(await reload(user)).toMatchObject({ email: user.email, emailVerifiedAt: null });
    expect(await countCodes({ userId: user.id })).toBe(0);
  });
});

test('a verified user gets 409', async () => {
  const user = await addUser({ emailVerifiedAt: new Date() });
  const res = await change(user, { email: users.email() });
  expect(res.status).toBe(409);
  expect(res.body).toEqual(errorBody('EMAIL_ALREADY_VERIFIED'));
  expect((await reload(user)).email).toBe(user.email);
});

test('needs a login', async () => {
  const res = await request(app).patch('/api/account/email').send({ email: users.email() });
  expect(res.status).toBe(401);
});

test('a user who is blocked while the request waits gets 401', async () => {
  const user = await addUser();
  const transaction = await sequelize.transaction();
  await user.update({ status: 'blocked' }, { transaction });
  const waiting = change(user, { email: users.email() }).then((res) => res);
  await new Promise((resolve) => {
    setTimeout(resolve, 300);
  });
  await transaction.commit();
  expect((await waiting).status).toBe(401);
  await expectUnchanged(user, 0);
});

test('nothing is saved and nothing is sent when a part fails', async () => {
  const user = await addUser();
  const email = users.email();
  const fail = jest.spyOn(authRepository, 'createCode').mockRejectedValueOnce(new Error('broken'));
  expect((await change(user, { email })).status).toBe(500);
  fail.mockRestore();
  await expectUnchanged(user, 0);
  await new Promise((resolve) => {
    setTimeout(resolve, 200);
  });
  await expect(waitForMails(email)).rejects.toThrow();
});

test.each([
  [{}, { email: [authMessages.email.required] }],
  [{ email: '' }, { email: [authMessages.email.required] }],
  [{ email: 'asha' }, { email: [authMessages.email.invalid] }],
  // The shared schema gives both messages here.
  [{ email: TOO_LONG }, { email: [authMessages.email.max, authMessages.email.invalid] }],
  [
    { email: 'a@b.test', emailVerifiedAt: '2026-01-01' },
    { emailVerifiedAt: [commonMessages.unknownField] },
  ],
])('rejects %j with the shared message', async (body, fields) => {
  const user = await addUser();
  const res = await change(user, body);
  expect(res.status).toBe(422);
  expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { fields }));
  await expectUnchanged(user, 0);
});
