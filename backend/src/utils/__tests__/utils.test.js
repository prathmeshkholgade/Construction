import pino from 'pino';
import { sequelize } from '../../config/sequelize.js';
import { ExpressError } from '../ExpressError.js';
import { inTransaction } from '../inTransaction.js';
import { loggerOptions } from '../logger.js';
import { comparePassword, hashPassword } from '../password.js';
import { formatOrganizationId } from '../publicIds.js';
import { createToken, hashToken } from '../tokens.js';

afterAll(() => sequelize.close());

describe('password (bcrypt)', () => {
  test('hashes and compares', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash).not.toContain('correct horse');
    expect(await comparePassword('correct horse', hash)).toBe(true);
    expect(await comparePassword('wrong', hash)).toBe(false);
  });

  test('does not silently cut passwords longer than 72 bytes', async () => {
    const hash = await hashPassword('a'.repeat(72));
    await expect(hashPassword('a'.repeat(73))).rejects.toThrow(RangeError);
    expect(await comparePassword('a'.repeat(73), hash)).toBe(false);
  });
});

describe('refresh token', () => {
  test('is random, and stored as a SHA-256 hash', () => {
    expect(createToken()).toMatch(/^[\w-]{43}$/);
    expect(createToken()).not.toBe(createToken());
    expect(hashToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

test.each([
  [124, 'ORG-000124'],
  [999999, 'ORG-999999'],
  [1000000, 'ORG-1000000'],
])('organization %i is shown as %s', (id, expected) => {
  expect(formatOrganizationId(id)).toBe(expected);
});

describe('inTransaction', () => {
  const deadlock = Object.assign(new Error('deadlock'), { parent: { code: 'ER_LOCK_DEADLOCK' } });

  test('repeats the work after a deadlock, at READ COMMITTED', async () => {
    const work = jest.fn(async (transaction) => transaction.options.isolationLevel);
    work.mockRejectedValueOnce(deadlock).mockRejectedValueOnce(deadlock);
    expect(await inTransaction(work)).toBe('READ COMMITTED');
    expect(work).toHaveBeenCalledTimes(3);
  });

  test('gives up after 3 attempts, and at once for another error', async () => {
    const stuck = jest.fn().mockRejectedValue(deadlock);
    await expect(inTransaction(stuck)).rejects.toBe(deadlock);
    expect(stuck).toHaveBeenCalledTimes(3);
    const broken = jest.fn().mockRejectedValue(new Error('other'));
    await expect(inTransaction(broken)).rejects.toThrow('other');
    expect(broken).toHaveBeenCalledTimes(1);
  });
});

test('logs never hold passwords, tokens, or the values of a failed query', () => {
  const lines = [];
  const log = pino({ ...loggerOptions, level: 'info' }, { write: (line) => lines.push(line) });
  const parent = Object.assign(new Error('failed'), { sql: 'SECRET', parameters: ['SECRET'] });
  const err = Object.assign(new Error('failed'), {
    sql: 'SECRET',
    parameters: ['SECRET'],
    parent,
    original: parent,
  });
  log.error({ err }, 'Request failed');
  log.info({
    req: { headers: { authorization: 'SECRET', cookie: 'SECRET' } },
    res: { headers: { 'set-cookie': ['SECRET'] } },
    body: { password: 'SECRET', token: 'SECRET', accessToken: 'SECRET', refreshToken: 'SECRET' },
  });
  expect(lines).toHaveLength(2);
  expect(lines.join()).not.toContain('SECRET');
});

test('ExpressError rejects unknown codes', () => {
  expect(() => new ExpressError('NOPE')).toThrow(TypeError);
});
