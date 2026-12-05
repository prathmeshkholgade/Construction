import { commonMessages, ERROR_CODES } from '@construction/shared';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { sequelize } from '../../../models/index.js';
import { createCommittedUsers } from '../../../test/committedUsers.js';
import {
  createMembership,
  createOrganization,
  createProject,
  createUser,
  findBuiltInRole,
} from '../../../test/factories.js';
import { signAccessToken } from '../../../utils/jwt.js';

const app = createApp();
const users = createCommittedUsers();

afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const errorBody = (code, fields) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message, ...(fields && { fields }) },
});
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
const addProjects = (organization, creator, list) =>
  Promise.all(list.map((changes) => createProject(undefined, organization, creator, changes)));
const list = (token, query = {}) =>
  request(app).get('/api/projects').query(query).set('Authorization', `Bearer ${token}`);

describe('GET /api/projects', () => {
  test('lists the projects of the active organization, newest first, in the contract shape', async () => {
    const { owner, organization, token } = await addOrganization();
    const [first] = await addProjects(organization, owner, [
      {
        codeNumber: 1,
        name: 'ABC Residential Tower',
        value: '250000000.00',
        startDate: '2026-01-01',
        expectedCompletionDate: '2027-12-31',
        description: 'Twin towers',
        status: 'in_progress',
        progressPercent: 65,
      },
      { codeNumber: 2, name: 'Commercial Complex', type: 'commercial' },
    ]);
    const other = await addOrganization();
    await addProjects(other.organization, other.owner, [{ codeNumber: 1, name: 'Not yours' }]);

    const res = await list(token);
    expect(res.status).toBe(200);
    expect(res.body.data.map(({ name }) => name)).toEqual([
      'Commercial Complex',
      'ABC Residential Tower',
    ]);
    expect(res.body.data[1]).toEqual({
      id: first.id,
      code: 'PRJ-001',
      name: 'ABC Residential Tower',
      type: 'residential',
      location: 'Pune',
      value: '250000000.00',
      currency: 'INR',
      startDate: '2026-01-01',
      expectedCompletionDate: '2027-12-31',
      description: 'Twin towers',
      status: 'in_progress',
      progressPercent: 65,
      createdAt: expect.any(String),
    });
    expect(res.body.meta).toEqual({ page: 1, pageSize: 20, total: 2, activeCount: 2 });
  });

  test('codes have three digits at least: PRJ-001, PRJ-999, PRJ-1000', async () => {
    const { owner, organization, token } = await addOrganization();
    await addProjects(organization, owner, [
      { codeNumber: 1 },
      { codeNumber: 999 },
      { codeNumber: 1000 },
    ]);
    const res = await list(token);
    expect(res.body.data.map(({ code }) => code)).toEqual(['PRJ-1000', 'PRJ-999', 'PRJ-001']);
  });

  test('pages of 20, and the active count covers every page', async () => {
    const { owner, organization, token } = await addOrganization();
    const statuses = ['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'];
    await addProjects(
      organization,
      owner,
      Array.from({ length: 25 }, (_, i) => ({ codeNumber: i + 1, status: statuses[i % 5] })),
    );

    const first = await list(token);
    expect(first.body.data).toHaveLength(20);
    expect(first.body.data[0].code).toBe('PRJ-025');
    // 25 projects, of which 5 completed and 5 cancelled.
    expect(first.body.meta).toEqual({ page: 1, pageSize: 20, total: 25, activeCount: 15 });

    const second = await list(token, { page: 2 });
    expect(second.body.data.map(({ code }) => code)).toEqual([
      'PRJ-005',
      'PRJ-004',
      'PRJ-003',
      'PRJ-002',
      'PRJ-001',
    ]);
    expect(second.body.meta).toEqual({ page: 2, pageSize: 20, total: 25, activeCount: 15 });

    const small = await list(token, { page: '3', pageSize: '10' });
    expect(small.body.data).toHaveLength(5);
    expect(small.body.meta).toMatchObject({ page: 3, pageSize: 10 });
    expect((await list(token, { page: 9 })).body.data).toEqual([]);
  });

  test('with no projects the list is empty', async () => {
    const { token } = await addOrganization();
    const res = await list(token);
    expect(res.body).toEqual({
      success: true,
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, activeCount: 0 },
    });
  });

  test.each(['Super Administrator', 'Administrator', 'Project Manager', 'Member'])(
    'a %s can list',
    async (roleName) => {
      const { owner, organization } = await addOrganization();
      await addProjects(organization, owner, [{ codeNumber: 1 }]);
      const user = await addUser();
      await createMembership(
        undefined,
        user,
        organization,
        await findBuiltInRole(undefined, roleName),
      );
      const res = await list(tokenOf(user, organization.id));
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    },
  );

  test('a user of another organization never sees these projects', async () => {
    const { organization } = await addOrganization();
    const stranger = await addOrganization();
    const res = await list(tokenOf(stranger.owner, organization.id));
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody('ORGANIZATION_REQUIRED'));
  });

  test('a suspended organization gives 403 ORGANIZATION_SUSPENDED', async () => {
    const { organization, token } = await addOrganization();
    await organization.update({ status: 'suspended' });
    expect((await list(token)).body).toEqual(errorBody('ORGANIZATION_SUSPENDED'));
  });

  describe('validation: the shared messages', () => {
    test.each([
      [{ page: '0' }, 'page', commonMessages.page.invalid],
      [{ page: 'abc' }, 'page', commonMessages.page.invalid],
      [{ page: '1.5' }, 'page', commonMessages.page.invalid],
      [{ pageSize: '0' }, 'pageSize', commonMessages.pageSize.invalid],
      [{ pageSize: '101' }, 'pageSize', commonMessages.pageSize.invalid],
      [{ sort: 'name' }, 'sort', commonMessages.unknownField],
    ])('%j', async (query, field, message) => {
      const { token } = await addOrganization();
      const res = await list(token, query);
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
    });
  });

  test('needs a login', async () => {
    expect((await request(app).get('/api/projects')).status).toBe(401);
  });
});
