import { verificationEmail } from '../../modules/auth/auth.emails.js';
import { logger } from '../logger.js';
import { sendInBackground } from '../mailer.js';
import { createCode, hashCode } from '../tokens.js';

afterEach(() => jest.restoreAllMocks());

test('a failed email does not throw, and its log has no code, address or server text', async () => {
  const log = jest.spyOn(logger, 'error').mockImplementation(() => {});
  const mail = verificationEmail({ to: 'asha@example.test', code: '123456' });
  const failure = Object.assign(new Error('550 asha@example.test rejected 123456'), {
    code: 'EENVELOPE',
    responseCode: 550,
    command: 'RCPT TO',
    response: '550 asha@example.test',
    rejected: ['asha@example.test'],
  });
  await sendInBackground(mail, () => Promise.reject(failure));
  expect(log).toHaveBeenCalledTimes(1);
  const logged = JSON.stringify(log.mock.calls);
  expect(logged).toContain('EENVELOPE');
  expect(logged).not.toMatch(/asha|123456/);
});

test('the email has the code and its validity as text and as HTML', () => {
  const { text, html } = verificationEmail({ to: 'asha@example.test', code: '012345' });
  for (const part of [text, html]) {
    expect(part).toContain('012345');
    expect(part).toContain('valid for 10 minutes');
  }
});

test('a code has 6 digits, and its hash needs the secret', () => {
  for (let i = 0; i < 200; i += 1) expect(createCode()).toMatch(/^\d{6}$/);
  expect(hashCode('123456')).toMatch(/^[0-9a-f]{64}$/);
  expect(hashCode('123456')).not.toBe(
    '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', // SHA-256 without a key
  );
});
