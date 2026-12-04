import '../../backend/src/test/setupEnv.js'; // first: it selects the _test database
import { test as base } from '@playwright/test';
import { sequelize } from '../../backend/src/config/sequelize.js';
import { createCommittedUsers } from '../../backend/src/test/committedUsers.js';
import { createUser } from '../../backend/src/test/factories.js';
import { hashPassword } from '../../backend/src/utils/password.js';

export const PASSWORD = 'building1';

export const test = base.extend({
  database: [
    // Playwright needs the empty pattern here.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use(sequelize);
      await sequelize.close();
    },
    { scope: 'worker', auto: true },
  ],

  /** addUser(changes) creates a user with PASSWORD and a finished profile. Removed after the test. */
  addUser: async ({ database: _database }, use) => {
    const users = createCommittedUsers();
    await use(async (changes) =>
      createUser(undefined, {
        email: users.email(),
        passwordHash: await hashPassword(PASSWORD),
        lastName: 'Rao',
        phoneCountry: 'IN',
        phoneNumber: '9876543210',
        emailVerifiedAt: new Date(),
        profileCompletedAt: new Date(),
        ...changes,
      }),
    );
    await users.cleanUp();
  },
});

export { expect } from '@playwright/test';
