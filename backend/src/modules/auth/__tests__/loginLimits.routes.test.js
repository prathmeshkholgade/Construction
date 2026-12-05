import { ERROR_CODES } from '@construction/shared';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { sequelize } from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import { createUser } from '../../../test/factories.js';
import { hashPassword } from '../../../utils/password.js';

const PASSWORD = 'building1';
const app = createApp();
app.set('trust proxy', 1); // so that a test can choose its IP address
const users = createCommittedUsers();

afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const login = (ip, email, password) =>
  request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send({ email, password });

async function loginTimes(count, ip, email, password) {
  const statuses = new Set();
  for (let i = 0; i < count; i += 1) {
    statuses.add((await login(ip, email(i), password)).status);
  }
  return [...statuses];
}

test('the 11th failed login for an email and IP address is refused, whatever the password', async () => {
  const email = users.email();
  await createUser(undefined, { email, passwordHash: await hashPassword(PASSWORD) });
  const same = () => email;

  // Right passwords and forms with mistakes do not count.
  expect(await loginTimes(12, '10.0.0.1', same, PASSWORD)).toEqual([200]);
  expect(await loginTimes(12, '10.0.0.1', same, '')).toEqual([422]);

  expect(await loginTimes(10, '10.0.0.1', same, 'wrong')).toEqual([401]);
  const refused = await login('10.0.0.1', email.toUpperCase(), PASSWORD);
  expect(refused.status).toBe(429);
  expect(refused.body.error).toEqual({
    code: 'TOO_MANY_REQUESTS',
    message: ERROR_CODES.TOO_MANY_REQUESTS.message,
  });
  expect(Number(refused.headers['retry-after'])).toBeGreaterThan(14 * 60);
  expect(Number(refused.headers['retry-after'])).toBeLessThanOrEqual(15 * 60);

  // The account is not locked: it still works from another address, and others from this one.
  expect((await login('10.0.0.2', email, PASSWORD)).status).toBe(200);
  expect((await login('10.0.0.1', users.email(), PASSWORD)).status).toBe(401);
});

test('the 101st failed login from an IP address is refused', async () => {
  const email = (i) => users.email(`unknown-${i}`);
  expect(await loginTimes(100, '10.0.0.3', email, 'wrong')).toEqual([401]);
  expect((await login('10.0.0.3', users.email(), 'wrong')).status).toBe(429);
  expect((await login('10.0.0.4', users.email(), 'wrong')).status).toBe(401);
});
