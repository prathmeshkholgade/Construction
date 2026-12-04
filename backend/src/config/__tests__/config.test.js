import { assertTestDatabase } from '../database.cjs';
import { parseEnv } from '../env.js';
import { isSupportedMysql } from '../sequelize.js';

const valid = {
  DB_USER: 'app',
  DB_NAME: 'construction',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('parseEnv', () => {
  test('applies defaults and splits CORS origins', () => {
    const env = parseEnv({ ...valid, CORS_ORIGINS: 'http://a.test, http://b.test' });
    expect(env).toMatchObject({ PORT: 5000, CORS_ORIGINS: ['http://a.test', 'http://b.test'] });
  });

  test('names every bad variable but never prints its value', () => {
    const parse = () => parseEnv({ ...valid, DB_USER: undefined, JWT_ACCESS_SECRET: 'tiny-value' });
    expect(parse).toThrow(/DB_USER[\s\S]*JWT_ACCESS_SECRET/);
    expect(parse).not.toThrow(/tiny-value/);
  });

  test('requires two different JWT secrets', () => {
    expect(() => parseEnv({ ...valid, JWT_REFRESH_SECRET: valid.JWT_ACCESS_SECRET })).toThrow(
      /JWT_REFRESH_SECRET/,
    );
  });
});

test('the test database guard only accepts names ending with _test', () => {
  expect(assertTestDatabase('construction_test')).toBe('construction_test');
  expect(() => assertTestDatabase('construction')).toThrow(/_test/);
  expect(() => assertTestDatabase(undefined)).toThrow(/_test/);
});

test.each([
  ['8.0.16', true],
  ['8.0.45', true],
  ['8.4.0-log', true],
  ['9.1.0', true],
  ['8.0.15', false],
  ['5.7.44', false],
  ['10.4.32-MariaDB', false],
])('MySQL %s supported: %s', (version, expected) => {
  expect(isSupportedMysql(version)).toBe(expected);
});
