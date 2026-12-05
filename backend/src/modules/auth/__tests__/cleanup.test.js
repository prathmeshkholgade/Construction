import { spawn } from 'node:child_process';
import path from 'node:path';
import {
  EmailVerificationCode,
  PasswordReset,
  RefreshToken,
  Session,
} from '../../../models/index.js';
import { sequelize } from '../../../config/sequelize.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import {
  createPasswordReset,
  createRefreshToken,
  createSession,
  createUser,
  createVerificationCode,
} from '../../../test/factories.js';
import { deleteExpiredLoginData, runCleanup } from '../cleanup.service.js';

// Times long before any other test's rows, so a run here never counts or deletes theirs.
const NOW = new Date('2001-02-01T00:00:00.000Z');
const CUTOFF = new Date('2001-01-02T00:00:00.000Z'); // NOW minus 30 days
const OLD = new Date(CUTOFF.getTime() - 1); // more than 30 days ago
const YOUNG = new Date(CUTOFF.getTime() + 1);
const LATER = new Date('2001-03-01T00:00:00.000Z'); // after NOW: still valid

const users = createCommittedUsers();
let user;
beforeEach(async () => {
  user = await createUser(undefined, { email: users.email() });
});
afterEach(() => users.cleanUp());
afterAll(() => sequelize.close());

const exists = async (Model, row) => (await Model.findByPk(row.id)) !== null;
const NOTHING = { sessions: 0, passwordResets: 0, verificationCodes: 0 };

describe('deleteExpiredLoginData', () => {
  test('deletes sessions expired or ended more than 30 days ago, with their tokens', async () => {
    const expired = await createSession(undefined, user, { expiresAt: OLD });
    const expiredTokens = [
      await createRefreshToken(undefined, expired, { replacedAt: OLD }),
      await createRefreshToken(undefined, expired),
    ];
    // Revoked long ago, although it would only expire later: the earlier time counts.
    const ended = await createSession(undefined, user, { expiresAt: LATER, endedAt: OLD });
    // Expired long ago and ended recently: the earlier time counts.
    const expiredThenEnded = await createSession(undefined, user, {
      expiresAt: OLD,
      endedAt: YOUNG,
    });
    const atCutoff = await createSession(undefined, user, { expiresAt: CUTOFF });
    const endedAtCutoff = await createSession(undefined, user, {
      expiresAt: LATER,
      endedAt: CUTOFF,
    });
    const young = await createSession(undefined, user, { expiresAt: YOUNG, endedAt: YOUNG });
    // An active "Remember this device" session, however old, keeps its replaced tokens.
    const active = await createSession(undefined, user, {
      rememberDevice: true,
      expiresAt: LATER,
      createdAt: new Date('2000-01-01T00:00:00.000Z'),
    });
    const replaced = await createRefreshToken(undefined, active, { replacedAt: OLD });

    expect(await deleteExpiredLoginData({ now: NOW })).toEqual({ ...NOTHING, sessions: 3 });

    for (const row of [expired, ended, expiredThenEnded]) {
      expect(await exists(Session, row)).toBe(false);
    }
    for (const token of expiredTokens) expect(await exists(RefreshToken, token)).toBe(false);
    for (const row of [atCutoff, endedAtCutoff, young, active]) {
      expect(await exists(Session, row)).toBe(true);
    }
    expect(await exists(RefreshToken, replaced)).toBe(true);
  });

  test('deletes reset links expired or used more than 30 days ago', async () => {
    const expired = await createPasswordReset(undefined, user, { expiresAt: OLD });
    const used = await createPasswordReset(undefined, user, { expiresAt: YOUNG, usedAt: OLD });
    const atCutoff = await createPasswordReset(undefined, user, { expiresAt: CUTOFF });
    const usedAtCutoff = await createPasswordReset(undefined, user, {
      expiresAt: YOUNG,
      usedAt: CUTOFF,
    });
    const unused = await createPasswordReset(undefined, user, { expiresAt: LATER });

    expect(await deleteExpiredLoginData({ now: NOW })).toEqual({ ...NOTHING, passwordResets: 2 });
    expect(await exists(PasswordReset, expired)).toBe(false);
    expect(await exists(PasswordReset, used)).toBe(false);
    for (const row of [atCutoff, usedAtCutoff, unused]) {
      expect(await exists(PasswordReset, row)).toBe(true);
    }
  });

  test('deletes verification codes expired more than 30 days ago', async () => {
    const expired = await createVerificationCode(undefined, user, { expiresAt: OLD });
    const atCutoff = await createVerificationCode(undefined, user, { expiresAt: CUTOFF });
    const young = await createVerificationCode(undefined, user, { expiresAt: YOUNG });

    expect(await deleteExpiredLoginData({ now: NOW })).toEqual({
      ...NOTHING,
      verificationCodes: 1,
    });
    expect(await exists(EmailVerificationCode, expired)).toBe(false);
    expect(await exists(EmailVerificationCode, atCutoff)).toBe(true);
    expect(await exists(EmailVerificationCode, young)).toBe(true);
  });

  test('works in batches until nothing old is left', async () => {
    for (let i = 0; i < 5; i += 1) {
      await createVerificationCode(undefined, user, { expiresAt: OLD });
      await createSession(undefined, user, { expiresAt: OLD });
    }
    expect(await deleteExpiredLoginData({ now: NOW, batchSize: 2 })).toEqual({
      ...NOTHING,
      sessions: 5,
      verificationCodes: 5,
    });
    expect(await deleteExpiredLoginData({ now: NOW, batchSize: 2 })).toEqual(NOTHING);
  });

  test('two runs at the same moment delete each row once and do no harm', async () => {
    for (let i = 0; i < 6; i += 1) {
      const session = await createSession(undefined, user, { expiresAt: OLD });
      await createRefreshToken(undefined, session);
      await createPasswordReset(undefined, user, { expiresAt: OLD });
    }
    const kept = await createSession(undefined, user, { expiresAt: LATER });

    const runs = await Promise.all([
      deleteExpiredLoginData({ now: NOW, batchSize: 2 }),
      deleteExpiredLoginData({ now: NOW, batchSize: 2 }),
    ]);
    const total = (key) => runs[0][key] + runs[1][key];
    expect(total('sessions')).toBe(6);
    expect(total('passwordResets')).toBe(6);
    expect(await Session.count({ where: { userId: user.id } })).toBe(1);
    expect(await exists(Session, kept)).toBe(true);
  });
});

describe('runCleanup', () => {
  const makeLog = () => ({ info: jest.fn(), error: jest.fn() });

  test('logs only the numbers of deleted rows and returns exit code 0', async () => {
    await createSession(undefined, user, { expiresAt: OLD });
    const log = makeLog();
    expect(await runCleanup({ log, now: NOW })).toBe(0);
    expect(log.info).toHaveBeenCalledTimes(1);
    expect(log.info).toHaveBeenCalledWith(
      { deleted: { ...NOTHING, sessions: 1 } },
      'Expired login data deleted',
    );
    expect(log.error).not.toHaveBeenCalled();
  });

  test('a failure is logged and gives exit code 1', async () => {
    const log = makeLog();
    const failure = new Error('database gone');
    const cleanup = jest.fn().mockRejectedValue(failure);
    expect(await runCleanup({ log, now: NOW, cleanup })).toBe(1);
    expect(log.error).toHaveBeenCalledWith({ err: failure }, 'Deleting expired login data failed');
    expect(log.info).not.toHaveBeenCalled();
  });
});

describe('the script', () => {
  const run = (env) =>
    new Promise((resolve) => {
      const child = spawn(process.execPath, [path.resolve('src/scripts/cleanupLoginData.js')], {
        env: { ...process.env, ...env },
        stdio: 'ignore',
      });
      child.on('exit', resolve);
    });

  test('ends with 0 on the test database', async () => {
    expect(await run({})).toBe(0);
  });

  test('ends with 1 when it cannot reach the database', async () => {
    expect(await run({ DB_PORT: '1' })).toBe(1);
  });
});
