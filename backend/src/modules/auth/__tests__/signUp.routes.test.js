import { authMessages, commonMessages, ERROR_CODES } from '@construction/shared';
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
  createUser,
  createVerificationCode,
} from '../../../test/factories.js';
import { readCode, waitForMails } from '../../../test/mail.js';
import { hashCode } from '../../../utils/tokens.js';
import * as authRepository from '../auth.repository.js';

const PASSWORD = 'building1';
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const app = createApp();
app.set('trust proxy', 1); // so that each test has its own IP address
const users = createCommittedUsers();
let ip = 0;

beforeEach(() => {
  ip += 1;
});
afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const makeForm = (changes) => ({
  fullName: 'Asha Devi Rao',
  email: users.email(),
  phoneCountry: 'IN',
  phoneNumber: '98765 43210',
  password: PASSWORD,
  confirmPassword: PASSWORD,
  ...changes,
});
const pick = ({ email, password }) => ({ email, password });
const post = (path, body) =>
  request(app).post(`/api/auth/${path}`).set('X-Forwarded-For', `10.1.0.${ip}`).send(body);
const signUp = (form) => post('signup', form);
const readCookie = (res) => /^(refresh_token=[^;]+)/.exec(res.headers['set-cookie']?.[0])?.[1];
const errorBody = (code, { message = ERROR_CODES[code].message, fields } = {}) => ({
  success: false,
  error: { code, message, ...(fields && { fields }) },
});
const ago = (milliseconds) => new Date(Date.now() - milliseconds);
const findUser = (email) => User.findOne({ where: { email } });
const addCodes = async (email, ages, userId = null) => {
  // Oldest first, because the newest is found by id.
  for (const age of [...ages].sort((a, b) => b - a)) {
    await createVerificationCode(undefined, { id: userId, email }, { createdAt: ago(age) });
  }
};
const expectTaken = (res) => {
  expect(res.status).toBe(422);
  expect(res.body).toEqual(
    errorBody('VALIDATION_ERROR', { fields: { email: [authMessages.email.taken] } }),
  );
};

test('creates the user, a code and a limited session, and emails the code', async () => {
  const form = makeForm();
  const before = Date.now();
  const res = await signUp({ ...form, email: ` ${form.email.toUpperCase()} ` });
  expect(res.status).toBe(201);
  expect(res.body.data).toMatchObject({
    accessToken: expect.any(String),
    user: { email: form.email, firstName: 'Asha Devi', lastName: 'Rao', name: 'Asha Devi Rao' },
    nextStep: 'verify_email',
    resendInSeconds: 60,
    organization: null,
    permissions: [],
  });

  const user = await findUser(form.email);
  expect(user).toMatchObject({
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
    emailVerifiedAt: null,
    profileCompletedAt: null,
    status: 'active',
  });
  expect(user.passwordHash).not.toContain(PASSWORD);

  const [mail, ...others] = await waitForMails(form.email);
  expect(others).toEqual([]);
  expect(JSON.stringify(mail)).not.toContain('Asha'); // nothing that a person typed
  const codes = await EmailVerificationCode.findAll({ where: { userId: user.id } });
  expect(codes).toHaveLength(1);
  expect(codes[0]).toMatchObject({
    email: form.email,
    codeHash: hashCode(readCode(mail)),
    failedAttempts: 0,
  });
  expect(codes[0].expiresAt - codes[0].createdAt).toBe(10 * MINUTE);

  // Not remembered: no end date on the cookie, and at most 24 hours.
  expect(res.headers['set-cookie'][0]).not.toMatch(/Expires/);
  const session = await Session.findOne({ where: { userId: user.id } });
  expect(session.rememberDevice).toBe(false);
  expect(session.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 24 * 60 * MINUTE);
  const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', readCookie(res));
  expect(refreshed.body.data.nextStep).toBe('verify_email');
});

test('one word leaves the last name empty', async () => {
  const form = makeForm({ fullName: '  Asha  ' });
  const res = await signUp(form);
  expect(res.body.data.user).toMatchObject({ firstName: 'Asha', lastName: null, name: 'Asha' });
});

test('log in tells the seconds until a new code, and only while the email is not verified', async () => {
  const form = makeForm();
  await signUp(form);
  await EmailVerificationCode.update(
    { createdAt: ago(20 * SECOND) },
    { where: { email: form.email } },
  );
  const login = async () => (await post('login', pick(form))).body.data;
  const waiting = await login();
  expect(waiting.nextStep).toBe('verify_email');
  expect(waiting.resendInSeconds).toBeGreaterThan(30);
  expect(waiting.resendInSeconds).toBeLessThanOrEqual(40);

  await User.update({ emailVerifiedAt: new Date() }, { where: { email: form.email } });
  expect(await login()).not.toHaveProperty('resendInSeconds');
});
test('nothing is saved and nothing is sent when a part fails', async () => {
  const form = makeForm();
  const fail = jest
    .spyOn(authRepository, 'createSession')
    .mockRejectedValueOnce(new Error('broken'));
  expect((await signUp(form)).status).toBe(500);
  fail.mockRestore();
  expect(await findUser(form.email)).toBeNull();
  expect(await EmailVerificationCode.count({ where: { email: form.email } })).toBe(0);
  expect((await signUp(form)).status).toBe(201);
  expect(await waitForMails(form.email)).toHaveLength(1);
});

describe('an address that is already used', () => {
  test('a verified and a blocked account are never replaced', async () => {
    for (const changes of [{ emailVerifiedAt: new Date() }, { status: 'blocked' }]) {
      const old = await createUser(undefined, { email: users.email(), ...changes });
      const res = await signUp(makeForm({ email: old.email }));
      expectTaken(res);
      expect(res.headers['set-cookie']).toBeUndefined();
      expect((await findUser(old.email)).id).toBe(old.id);
      expect(await EmailVerificationCode.count({ where: { email: old.email } })).toBe(0);
    }
  });

  test('an account that was never verified is replaced, and nothing of it works any more', async () => {
    const form = makeForm();
    const first = await signUp(form);
    const old = await findUser(form.email);
    await createPasswordReset(undefined, old);
    await EmailVerificationCode.update(
      { createdAt: ago(MINUTE) },
      { where: { email: form.email } },
    );

    const second = await signUp({
      ...form,
      password: 'another22',
      confirmPassword: 'another22',
      fullName: 'New Person',
    });
    expect(second.status).toBe(201);
    const user = await findUser(form.email);
    expect(user.id).not.toBe(old.id);
    expect(user.firstName).toBe('New');

    expect((await post('login', pick(form))).status).toBe(401);
    expect((await post('login', { email: form.email, password: 'another22' })).status).toBe(200);
    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', readCookie(first));
    expect(refreshed.status).toBe(401);
    const withOldToken = await request(app)
      .post('/api/account/logout-all')
      .set('Authorization', `Bearer ${first.body.data.accessToken}`);
    expect(withOldToken.status).toBe(401);
    expect(await PasswordReset.count({ where: { userId: old.id } })).toBe(0);
    expect(await EmailVerificationCode.count({ where: { userId: old.id } })).toBe(0);
    expect(await EmailVerificationCode.count({ where: { userId: user.id } })).toBe(1);
  });

  test('an account that is verified while the sign up waits is not replaced', async () => {
    const old = await createUser(undefined, { email: users.email() });
    const transaction = await sequelize.transaction();
    await old.update({ emailVerifiedAt: new Date() }, { transaction });
    const waiting = signUp(makeForm({ email: old.email })).then((res) => res);
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await transaction.commit();
    expectTaken(await waiting);
    expect((await findUser(old.email)).id).toBe(old.id);
  });

  test.each([false, true])(
    'several sign ups at the same moment leave one account (one exists: %s)',
    async (exists) => {
      const form = makeForm();
      if (exists) await createUser(undefined, { email: form.email });
      const results = await Promise.all([signUp(form), signUp(form), signUp(form)]);
      expect(results.map(({ status }) => status).sort()).toEqual([201, 429, 429]);
      expect(await User.count({ where: { email: form.email } })).toBe(1);
      expect(await EmailVerificationCode.count({ where: { email: form.email } })).toBe(1);
      const { data } = results.find(({ status }) => status === 201).body;
      expect((await findUser(form.email)).id).toBe(data.user.id);
      const { id } = await Session.findOne({ where: { userId: data.user.id } });
      expect(await RefreshToken.count({ where: { sessionId: id } })).toBe(1);
      expect(await waitForMails(form.email)).toHaveLength(1);
    },
  );
});

describe('limits on codes for the address', () => {
  const expectRefused = async (form, message, retryAfter) => {
    const before = await findUser(form.email);
    const res = await signUp(form);
    expect(res.status).toBe(429);
    expect(res.body).toEqual(errorBody('TOO_MANY_REQUESTS', { message }));
    const seconds = Number(res.headers['retry-after']);
    expect(seconds).toBeGreaterThan(retryAfter - 5);
    expect(seconds).toBeLessThanOrEqual(retryAfter);
    expect((await findUser(form.email))?.id).toBe(before?.id); // nothing was replaced
  };

  test('a new code is possible after 60 seconds', async () => {
    const form = makeForm();
    await signUp(form);
    await expectRefused(form, authMessages.waitForCode, 60);
    await EmailVerificationCode.update(
      { createdAt: ago(50 * SECOND) },
      { where: { email: form.email } },
    );
    await expectRefused(form, authMessages.waitForCode, 10);
    await EmailVerificationCode.update(
      { createdAt: ago(60 * SECOND) },
      { where: { email: form.email } },
    );
    expect((await signUp(form)).status).toBe(201);
  });

  test('at most 5 codes in an hour, also of accounts that were replaced', async () => {
    const form = makeForm();
    await addCodes(
      form.email,
      [50, 40, 30, 20, 10].map((minutes) => minutes * MINUTE),
    );
    await expectRefused(form, authMessages.tooManyCodes, 10 * 60);
  });

  test('a code from an hour ago no longer counts', async () => {
    const form = makeForm();
    await addCodes(
      form.email,
      [60, 40, 30, 20, 10].map((minutes) => minutes * MINUTE),
    );
    expect((await signUp(form)).status).toBe(201);
  });
});

test('the 21st sign up from an IP address within an hour is refused', async () => {
  const taken = await createUser(undefined, { email: users.email(), emailVerifiedAt: new Date() });
  const form = makeForm({ email: taken.email });
  for (let i = 0; i < 20; i += 1) expectTaken(await signUp(form));
  expect((await signUp({ ...form, email: 'asha' })).status).toBe(422); // mistakes do not count
  const res = await signUp(makeForm());
  expect(res.status).toBe(429);
  expect(res.body).toEqual(errorBody('TOO_MANY_REQUESTS'));
  expect(Number(res.headers['retry-after'])).toBeGreaterThan(50 * 60);
});

test.each([
  [{ fullName: '' }, { fullName: [authMessages.fullName.required] }],
  [{ fullName: 'a'.repeat(101) }, { fullName: [authMessages.fullName.max] }],
  [{ email: '' }, { email: [authMessages.email.required] }],
  [{ email: 'asha' }, { email: [authMessages.email.invalid] }],
  [{ phoneCountry: 'XX' }, { phoneCountry: [authMessages.phoneCountry.invalid] }],
  [{ phoneNumber: '' }, { phoneNumber: [authMessages.phoneNumber.required] }],
  [{ phoneNumber: '123' }, { phoneNumber: [authMessages.phoneNumber.invalid] }],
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
  [{ emailVerifiedAt: '2026-01-01' }, { emailVerifiedAt: [commonMessages.unknownField] }],
])('rejects %j', async (changes, fields) => {
  const form = makeForm(changes);
  const res = await signUp(form);
  expect(res.status).toBe(422);
  expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { fields }));
});
