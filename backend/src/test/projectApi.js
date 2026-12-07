import { ERROR_CODES } from '@construction/shared';
import request from 'supertest';
import { createApp } from '../app.js';
import { createCommittedUsers } from './committedUsers.js';
import { createMembership, createOrganization, createUser, findBuiltInRole } from './factories.js';
import { signAccessToken } from '../utils/jwt.js';

/**
 * Helpers for the project module's API tests. Rows are committed (the services open their own
 * transactions), so each test file calls cleanUp() in afterAll.
 */
export function createProjectApi() {
  const app = createApp();
  const users = createCommittedUsers();

  const addUser = () =>
    createUser(undefined, {
      email: users.email(),
      firstName: 'Asha',
      lastName: 'Rao',
      phoneCountry: 'IN',
      phoneNumber: '9123456780',
      emailVerifiedAt: new Date(),
      profileCompletedAt: new Date(),
    });

  const tokenOf = (user, organizationId) =>
    signAccessToken({
      userId: user.id,
      organizationId,
      latestExpiry: new Date(Date.now() + 60 * 60 * 1000),
    });

  /** An organization whose owner is its Super Administrator. */
  async function addOrganization() {
    const owner = await addUser();
    const organization = await createOrganization(undefined, owner);
    await createMembership(
      undefined,
      owner,
      organization,
      await findBuiltInRole(undefined, 'Super Administrator'),
    );
    return { owner, organization, token: tokenOf(owner, organization.id) };
  }

  /** A token of a new user who holds a built-in role in the organization. */
  async function tokenWithRole(organization, roleName) {
    const user = await addUser();
    await createMembership(
      undefined,
      user,
      organization,
      await findBuiltInRole(undefined, roleName),
    );
    return tokenOf(user, organization.id);
  }

  /** call(token).get(url), .post(url), ...: a request with the Bearer header. */
  const call = (token) => {
    const agent = request(app);
    const withToken = (method) => (url) =>
      agent[method](url).set('Authorization', `Bearer ${token}`);
    return {
      get: withToken('get'),
      post: withToken('post'),
      put: withToken('put'),
      patch: withToken('patch'),
      delete: withToken('delete'),
    };
  };

  return { app, users, addUser, tokenOf, addOrganization, tokenWithRole, call };
}

export const errorBody = (code, fields) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message, ...(fields && { fields }) },
});
