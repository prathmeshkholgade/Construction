import { assertTestDatabase } from '../database.cjs';
import { parseEnv } from '../env.js';
import { isSupportedMysql } from '../sequelize.js';

const valid = {
  DB_USER: 'app',
  DB_NAME: 'construction',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  VERIFICATION_CODE_SECRET: 'b'.repeat(32),
  MAIL_DRIVER: 'file',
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
});

describe('email settings', () => {
  const smtp = {
    MAIL_DRIVER: 'smtp',
    MAIL_FROM: 'app@example.test',
    SMTP_HOST: 'smtp.example.test',
    SMTP_USER: 'app',
    SMTP_PASS: 'secret-value',
  };
  const test_ = { NODE_ENV: 'test', DB_NAME_TEST: 'construction_test' };

  test('real email needs every SMTP setting', () => {
    expect(parseEnv({ ...valid, ...smtp })).toMatchObject({ SMTP_PORT: 465, SMTP_SECURE: true });
    expect(() => parseEnv({ ...valid, MAIL_DRIVER: 'smtp' })).toThrow(
      /MAIL_FROM[\s\S]*SMTP_HOST[\s\S]*SMTP_USER[\s\S]*SMTP_PASS/,
    );
  });

  const production = { NODE_ENV: 'production', APP_URL: 'https://app.example.test' };

  test('a test never sends real email, and production always does', () => {
    expect(parseEnv({ ...valid, ...test_ }).MAIL_DRIVER).toBe('file');
    expect(() => parseEnv({ ...valid, ...test_, ...smtp })).toThrow(/MAIL_DRIVER/);
    expect(() => parseEnv({ ...valid, ...test_, MAIL_DRIVER: undefined })).toThrow(/MAIL_DRIVER/);
    expect(parseEnv({ ...valid, ...smtp, ...production }).MAIL_DRIVER).toBe('smtp');
    expect(() => parseEnv({ ...valid, ...production })).toThrow(/MAIL_DRIVER/);
  });

  test('production needs the address of the web app for links; elsewhere it has a default', () => {
    expect(() => parseEnv({ ...valid, ...smtp, NODE_ENV: 'production' })).toThrow(/APP_URL/);
    expect(() => parseEnv({ ...valid, APP_URL: 'javascript:alert(1)' })).toThrow(/APP_URL/);
    expect(parseEnv(valid).APP_URL).toBe('http://localhost:5173');
  });

  test('the key for email codes is required', () => {
    expect(() => parseEnv({ ...valid, VERIFICATION_CODE_SECRET: undefined })).toThrow(
      /VERIFICATION_CODE_SECRET/,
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
