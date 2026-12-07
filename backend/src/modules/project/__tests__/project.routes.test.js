import { commonMessages, ERROR_CODES, projectMessages as pm } from '@construction/shared';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { Project, sequelize } from '../../../models/index.js';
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
      clientName: null,
      projectManagerName: null,
      executionStage: 'planning',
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

describe('POST /api/projects', () => {
  const FIELDS = {
    name: '  ABC Residential Tower ',
    type: 'residential',
    location: 'Bhopal, Madhya Pradesh',
    value: 250000000.5,
    startDate: '2026-12-10',
    expectedCompletionDate: '2028-06-30',
    description: 'Two towers of 18 floors',
  };
  const create = (token, body = FIELDS) =>
    request(app).post('/api/projects').set('Authorization', `Bearer ${token}`).send(body);
  const projectsOf = (organization) =>
    Project.findAll({ where: { organizationId: organization.id }, order: [['codeNumber', 'ASC']] });

  test('saves the project with the next code, Planning, 0% and INR, and it is listed first', async () => {
    const { owner, organization, token } = await addOrganization();
    await addProjects(organization, owner, [{ codeNumber: 1 }]);

    const res = await create(token);
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      code: 'PRJ-002',
      name: 'ABC Residential Tower',
      type: 'residential',
      location: 'Bhopal, Madhya Pradesh',
      value: '250000000.50',
      currency: 'INR',
      startDate: '2026-12-10',
      expectedCompletionDate: '2028-06-30',
      description: 'Two towers of 18 floors',
      status: 'planning',
      progressPercent: 0,
      clientName: null,
      projectManagerName: null,
      executionStage: 'planning',
      createdAt: expect.any(String),
    });
    const saved = await Project.findByPk(res.body.data.id);
    expect(saved).toMatchObject({ organizationId: organization.id, createdByUserId: owner.id });
    expect((await list(token)).body.data[0]).toEqual(res.body.data);
  });

  test('ten at the same moment get ten codes without a gap; another organization starts at PRJ-001', async () => {
    const { organization, token } = await addOrganization();
    const answers = await Promise.all(
      Array.from({ length: 10 }, (_, i) => create(token, { ...FIELDS, name: `Project ${i}` })),
    );
    expect(answers.map(({ status }) => status)).toEqual(Array(10).fill(201));
    expect(answers.map(({ body }) => body.data.code).sort()).toEqual(
      Array.from({ length: 10 }, (_, i) => `PRJ-${String(i + 1).padStart(3, '0')}`),
    );
    expect((await projectsOf(organization)).map(({ codeNumber }) => codeNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);

    const other = await addOrganization();
    expect((await create(other.token)).body.data.code).toBe('PRJ-001');
  });

  test('the description is optional; empty is stored as null', async () => {
    const { token } = await addOrganization();
    const withoutDescription = { ...FIELDS };
    delete withoutDescription.description;
    expect((await create(token, withoutDescription)).body.data.description).toBeNull();
    expect((await create(token, { ...FIELDS, description: '' })).body.data.description).toBeNull();
  });

  test.each([
    ['the highest value', { value: 9999999999999.99 }, '9999999999999.99'],
    ['two decimals', { value: 0.01 }, '0.01'],
    ['a value sent as text', { value: '1250.75' }, '1250.75'],
  ])('accepts %s', async (_name, changes, value) => {
    const { token } = await addOrganization();
    const res = await create(token, { ...FIELDS, ...changes });
    expect(res.status).toBe(201);
    expect(res.body.data.value).toBe(value);
  });

  test('accepts the same start and completion day', async () => {
    const { token } = await addOrganization();
    const res = await create(token, {
      ...FIELDS,
      startDate: '2027-01-01',
      expectedCompletionDate: '2027-01-01',
    });
    expect(res.status).toBe(201);
  });

  test.each(['Super Administrator', 'Administrator', 'Project Manager'])(
    'a %s can create',
    async (roleName) => {
      const { organization } = await addOrganization();
      const user = await addUser();
      await createMembership(
        undefined,
        user,
        organization,
        await findBuiltInRole(undefined, roleName),
      );
      const res = await create(tokenOf(user, organization.id));
      expect(res.status).toBe(201);
      expect((await Project.findByPk(res.body.data.id)).createdByUserId).toBe(user.id);
    },
  );

  test('a Member gets 403 FORBIDDEN and nothing is saved', async () => {
    const { organization } = await addOrganization();
    const member = await addUser();
    await createMembership(
      undefined,
      member,
      organization,
      await findBuiltInRole(undefined, 'Member'),
    );
    const res = await create(tokenOf(member, organization.id));
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody('FORBIDDEN'));
    expect(await projectsOf(organization)).toHaveLength(0);
  });

  test('a token for another organization or a suspended one is refused', async () => {
    const { organization } = await addOrganization();
    const stranger = await addOrganization();
    expect((await create(tokenOf(stranger.owner, organization.id))).body).toEqual(
      errorBody('ORGANIZATION_REQUIRED'),
    );
    const { token } = await addOrganization();
    const suspended = await addOrganization();
    await suspended.organization.update({ status: 'suspended' });
    expect((await create(suspended.token)).body).toEqual(errorBody('ORGANIZATION_SUSPENDED'));
    expect((await create(token)).status).toBe(201);
  });

  describe('validation: the same shared messages as the form', () => {
    const long = (n) => 'a'.repeat(n);
    test.each([
      ['name', '', pm.name.required],
      ['name', '   ', pm.name.required],
      ['name', long(151), pm.name.max],
      ['type', '', pm.type.invalid],
      ['type', 'castle', pm.type.invalid],
      ['location', '', pm.location.required],
      ['location', long(256), pm.location.max],
      ['value', '', pm.value.required],
      ['value', 'abc', pm.value.required],
      ['value', 0, pm.value.positive],
      ['value', -5, pm.value.positive],
      ['value', 1.234, pm.value.decimals],
      ['value', 10000000000000, pm.value.max],
      ['startDate', '', pm.startDate.invalid],
      ['startDate', '2026-02-30', pm.startDate.invalid],
      ['startDate', '10/12/2026', pm.startDate.invalid],
      ['expectedCompletionDate', '', pm.expectedCompletionDate.invalid],
      ['expectedCompletionDate', '2026-12-09', pm.expectedCompletionDate.beforeStart],
      ['description', long(501), pm.description.max],
      ['description', 5, pm.description.invalid],
      ['organizationId', 1, commonMessages.unknownField],
      ['createdByUserId', 1, commonMessages.unknownField],
      ['codeNumber', 7, commonMessages.unknownField],
      ['status', 'completed', commonMessages.unknownField],
      ['currency', 'USD', commonMessages.unknownField],
    ])('%s = %j', async (field, value, message) => {
      const { organization, token } = await addOrganization();
      const res = await create(token, { ...FIELDS, [field]: value });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
      expect(await projectsOf(organization)).toHaveLength(0);
    });

    test('missing fields each get their message', async () => {
      const { token } = await addOrganization();
      const res = await create(token, {});
      expect(res.body.error.fields).toEqual({
        name: [pm.name.required],
        type: [pm.type.invalid],
        location: [pm.location.required],
        value: [pm.value.required],
        startDate: [pm.startDate.invalid],
        expectedCompletionDate: [pm.expectedCompletionDate.invalid],
      });
    });
  });

  test('needs a login', async () => {
    expect((await request(app).post('/api/projects').send(FIELDS)).status).toBe(401);
  });
});

describe('GET /api/projects/:id', () => {
  const read = (token, id) =>
    request(app).get(`/api/projects/${id}`).set('Authorization', `Bearer ${token}`);

  test('returns the project as in the list, for every role', async () => {
    const { owner, organization, token } = await addOrganization();
    const [project] = await addProjects(organization, owner, [
      { codeNumber: 7, name: 'ABC Residential Tower', value: '250000000.50' },
    ]);
    const res = await read(token, project.id);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual((await list(token)).body.data[0]);
    expect(res.body.data).toMatchObject({ code: 'PRJ-007', value: '250000000.50' });

    const member = await addUser();
    await createMembership(
      undefined,
      member,
      organization,
      await findBuiltInRole(undefined, 'Member'),
    );
    expect((await read(tokenOf(member, organization.id), project.id)).status).toBe(200);
  });

  test('a project of another organization and one that does not exist give the same 404', async () => {
    const other = await addOrganization();
    const [foreign] = await addProjects(other.organization, other.owner, [{ codeNumber: 1 }]);
    const { token } = await addOrganization();
    const notOurs = await read(token, foreign.id);
    const missing = await read(token, 4294967295);
    expect(notOurs.status).toBe(404);
    expect(notOurs.body).toEqual(errorBody('NOT_FOUND'));
    expect(missing.body).toEqual(notOurs.body);
  });

  test.each(['abc', '0', '-1', '1.5', '4294967296'])(
    'the ID %s gets the shared message',
    async (id) => {
      const { token } = await addOrganization();
      const res = await read(token, id);
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { id: [commonMessages.id.invalid] }));
    },
  );

  test('a suspended organization and no login are refused', async () => {
    const { owner, organization, token } = await addOrganization();
    const [project] = await addProjects(organization, owner, [{ codeNumber: 1 }]);
    expect((await request(app).get(`/api/projects/${project.id}`)).status).toBe(401);
    await organization.update({ status: 'suspended' });
    expect((await read(token, project.id)).body).toEqual(errorBody('ORGANIZATION_SUSPENDED'));
  });
});
