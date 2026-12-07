import { BUILT_IN_ROLES, ERROR_CODES, PERMISSIONS } from '@construction/shared';
import { Router } from 'express';
import request from 'supertest';
import { createApp } from '../../app.js';
import {
  Organization,
  OrganizationMember,
  Permission,
  sequelize,
  User,
} from '../../models/index.js';
import { createCommittedUsers } from '../../test/committedUsers.js';
import {
  createMembership,
  createOrganization,
  createUser,
  findBuiltInRole,
} from '../../test/factories.js';
import { signAccessToken } from '../../utils/jwt.js';
import { sendSuccess } from '../../utils/responseHandler.js';
import { authenticate } from '../authenticate.js';
import { authorize } from '../authorize.js';
import { requireVerifiedEmail } from '../requireVerifiedEmail.js';

const ALL = Object.values(PERMISSIONS);
// The approved tables in docs/modules/auth/db.md plus each module's "Permissions" section, typed again so the seeder is checked against it.
const GRANTS = {
  [BUILT_IN_ROLES.superAdministrator]: ALL,
  [BUILT_IN_ROLES.administrator]: [
    'projects.view',
    'projects.create',
    'projects.edit',
    'members.view',
    'members.manage',
    'partners.manage', // project module (docs/modules/project/db.md)
    'milestones.manage',
    'project_structure.manage', // project-structure module (docs/modules/project-structure/db.md)
    'planning.manage', // planning module (docs/modules/planning/README.md)
    'planning.approve',
  ],
  [BUILT_IN_ROLES.projectManager]: [
    'projects.view',
    'projects.create',
    'projects.edit',
    'members.view',
    'partners.manage',
    'milestones.manage',
    'project_structure.manage',
    'planning.manage',
    'planning.approve',
  ],
  [BUILT_IN_ROLES.member]: ['projects.view'],
};

const showAuth = (req, res) =>
  sendSuccess(res, { organizationId: req.auth.organizationId, permissions: req.auth.permissions });
const routes = Router();
routes.get('/any', authenticate, authorize(), showAuth);
for (const permission of ALL)
  routes.get(`/can/${permission}`, authenticate, authorize(permission), showAuth);
routes.get('/verified', authenticate, requireVerifiedEmail, (req, res) => sendSuccess(res, 'ok'));
const app = createApp({ routes });

const users = createCommittedUsers();
const inOneHour = new Date(Date.now() + 60 * 60 * 1000);
const errorBody = (code) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message },
});

afterAll(async () => {
  await users.cleanUp();
  await sequelize.close();
});

const addUser = (overrides) =>
  createUser(undefined, { email: users.email(), emailVerifiedAt: new Date(), ...overrides });
const addOrganization = (owner, overrides) => createOrganization(undefined, owner, overrides);
const role = (name) => findBuiltInRole(undefined, name);
async function join(user, organization, roleName = BUILT_IN_ROLES.member) {
  return createMembership(undefined, user, organization, await role(roleName));
}
/** A verified user with one membership in an active organization. */
async function addMember(
  roleName = BUILT_IN_ROLES.member,
  { user: userOverrides, organization: orgOverrides } = {},
) {
  const user = await addUser(userOverrides);
  const organization = await addOrganization(user, orgOverrides);
  await join(user, organization, roleName);
  return { user, organization };
}
const tokenFor = (user, organization) => ({
  Authorization: `Bearer ${signAccessToken({
    userId: user.id,
    organizationId: organization?.id ?? null,
    latestExpiry: inOneHour,
  })}`,
});
const call = (path, headers) => request(app).get(`/api${path}`).set(headers);
const expectError = (res, code) => {
  expect(res.status).toBe(ERROR_CODES[code].status);
  expect(res.body).toEqual(errorBody(code));
};

describe('defining a route', () => {
  test.each(['projects.delete', '', 'PROJECTS.VIEW', BUILT_IN_ROLES.superAdministrator, 7])(
    'an unknown permission %j throws, so the API stops at start',
    (name) => expect(() => authorize(name)).toThrow(/permission/i),
  );

  test('every name in PERMISSIONS exists in the seeded permissions table', async () => {
    const seeded = (await Permission.findAll({ attributes: ['name'] })).map(({ name }) => name);
    expect(seeded).toEqual(expect.arrayContaining(ALL));
  });
});

describe('built-in roles', () => {
  test.each(Object.keys(GRANTS))('%s gets exactly its seeded permissions', async (roleName) => {
    const { user, organization } = await addMember(roleName);
    const headers = tokenFor(user, organization);
    const answers = {};
    for (const permission of ALL)
      answers[permission] = (await call(`/can/${permission}`, headers)).status;
    const expected = Object.fromEntries(
      ALL.map((permission) => [permission, GRANTS[roleName].includes(permission) ? 200 : 403]),
    );
    expect(answers).toEqual(expected);

    const res = await call('/any', headers);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      organizationId: organization.id,
      permissions: [...GRANTS[roleName]].sort(),
    });
  });
});

describe('the first problem decides the answer', () => {
  test('401 comes before everything else', async () => {
    const user = await addUser({ emailVerifiedAt: null, status: 'blocked' });
    expectError(await call('/can/projects.create', tokenFor(user, null)), 'UNAUTHORIZED');
    expectError(await call('/any', {}), 'UNAUTHORIZED');
  });

  test('EMAIL_NOT_VERIFIED alone', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.superAdministrator, {
      user: { emailVerifiedAt: null },
    });
    expectError(
      await call('/can/projects.create', tokenFor(user, organization)),
      'EMAIL_NOT_VERIFIED',
    );
    expectError(await call('/verified', tokenFor(user, organization)), 'EMAIL_NOT_VERIFIED');
  });

  test('EMAIL_NOT_VERIFIED comes before a missing organization', async () => {
    const user = await addUser({ emailVerifiedAt: null });
    expectError(await call('/can/projects.create', tokenFor(user, null)), 'EMAIL_NOT_VERIFIED');
  });

  test('EMAIL_NOT_VERIFIED comes before a suspended organization and a missing permission', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.member, {
      user: { emailVerifiedAt: null },
      organization: { status: 'suspended' },
    });
    expectError(
      await call('/can/projects.create', tokenFor(user, organization)),
      'EMAIL_NOT_VERIFIED',
    );
  });

  test('requireVerifiedEmail lets a verified user without an organization through', async () => {
    const user = await addUser();
    expect((await call('/verified', tokenFor(user, null))).status).toBe(200);
  });

  test('ORGANIZATION_REQUIRED alone: no membership', async () => {
    const user = await addUser();
    expectError(await call('/any', tokenFor(user, null)), 'ORGANIZATION_REQUIRED');
    expectError(await call('/can/projects.view', tokenFor(user, null)), 'ORGANIZATION_REQUIRED');
  });

  test('ORGANIZATION_REQUIRED for a token without an organization, also with an active membership', async () => {
    const { user } = await addMember(BUILT_IN_ROLES.superAdministrator);
    expectError(await call('/any', tokenFor(user, null)), 'ORGANIZATION_REQUIRED');
  });

  test('ORGANIZATION_SUSPENDED alone: the active organization is suspended', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.superAdministrator, {
      organization: { status: 'suspended' },
    });
    expectError(await call('/any', tokenFor(user, organization)), 'ORGANIZATION_SUSPENDED');
  });

  test('ORGANIZATION_SUSPENDED comes before a missing permission', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.member, {
      organization: { status: 'suspended' },
    });
    expectError(
      await call('/can/projects.create', tokenFor(user, organization)),
      'ORGANIZATION_SUSPENDED',
    );
  });

  test('ORGANIZATION_SUSPENDED for a token without an organization when all of the user’s are', async () => {
    const { user } = await addMember(BUILT_IN_ROLES.member, {
      organization: { status: 'suspended' },
    });
    await join(user, await addOrganization(user, { status: 'suspended' }));
    expectError(await call('/any', tokenFor(user, null)), 'ORGANIZATION_SUSPENDED');
  });

  test('FORBIDDEN alone: the role lacks the permission', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.member);
    expectError(await call('/can/projects.create', tokenFor(user, organization)), 'FORBIDDEN');
  });
});

describe('the next request with the same access token', () => {
  test('uses a changed role', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.member);
    const headers = tokenFor(user, organization);
    expectError(await call('/can/projects.create', headers), 'FORBIDDEN');
    const manager = await role(BUILT_IN_ROLES.projectManager);
    await OrganizationMember.update(
      { roleId: manager.id, roleScopeId: 0 },
      { where: { userId: user.id } },
    );
    expect((await call('/can/projects.create', headers)).status).toBe(200);
    const member = await role(BUILT_IN_ROLES.member);
    await OrganizationMember.update(
      { roleId: member.id, roleScopeId: 0 },
      { where: { userId: user.id } },
    );
    expectError(await call('/can/projects.create', headers), 'FORBIDDEN');
  });

  test.each([
    [
      'a removed membership',
      'ORGANIZATION_REQUIRED',
      ({ user }) => OrganizationMember.destroy({ where: { userId: user.id } }),
    ],
    [
      'a suspended organization',
      'ORGANIZATION_SUSPENDED',
      ({ organization }) =>
        Organization.update({ status: 'suspended' }, { where: { id: organization.id } }),
    ],
    [
      'a blocked user',
      'UNAUTHORIZED',
      ({ user }) => User.update({ status: 'blocked' }, { where: { id: user.id } }),
    ],
  ])('refuses after %s', async (_name, code, change) => {
    const member = await addMember(BUILT_IN_ROLES.superAdministrator);
    const headers = tokenFor(member.user, member.organization);
    expect((await call('/any', headers)).status).toBe(200);
    await change(member);
    expectError(await call('/any', headers), code);
  });

  test('a suspended organization that is active again works again', async () => {
    const { user, organization } = await addMember();
    const headers = tokenFor(user, organization);
    await Organization.update({ status: 'suspended' }, { where: { id: organization.id } });
    expectError(await call('/any', headers), 'ORGANIZATION_SUSPENDED');
    await Organization.update({ status: 'active' }, { where: { id: organization.id } });
    expect((await call('/any', headers)).status).toBe(200);
  });
});

describe('the organization comes from the token and the database', () => {
  test('a token for an organization the user does not belong to gives no access to it', async () => {
    const { user } = await addMember(BUILT_IN_ROLES.superAdministrator);
    const other = await addMember(BUILT_IN_ROLES.member);
    expectError(await call('/any', tokenFor(user, other.organization)), 'ORGANIZATION_REQUIRED');
    expectError(
      await call('/can/projects.view', tokenFor(user, other.organization)),
      'ORGANIZATION_REQUIRED',
    );
  });

  test('a token for an organization that does not exist gives no access', async () => {
    const { user } = await addMember(BUILT_IN_ROLES.superAdministrator);
    expectError(await call('/any', tokenFor(user, { id: 2_000_000_000 })), 'ORGANIZATION_REQUIRED');
  });

  test('an organization or role named in the request is ignored', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.member);
    const other = await addMember(BUILT_IN_ROLES.superAdministrator);
    const res = await request(app)
      .get(
        `/api/can/projects.create?organizationId=${other.organization.id}&role=Super%20Administrator`,
      )
      .set({ ...tokenFor(user, organization), 'X-Organization-Id': String(other.organization.id) });
    expectError(res, 'FORBIDDEN');
    const seen = await request(app)
      .get(`/api/any?organizationId=${other.organization.id}`)
      .set(tokenFor(user, organization));
    expect(seen.body.data).toEqual({
      organizationId: organization.id,
      permissions: ['projects.view'],
    });
  });

  test('with several memberships, only the token’s organization counts', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.member);
    const second = await addOrganization(user);
    await join(user, second, BUILT_IN_ROLES.superAdministrator);
    expectError(await call('/can/projects.create', tokenFor(user, organization)), 'FORBIDDEN');
    expect((await call('/can/projects.create', tokenFor(user, second))).status).toBe(200);
  });
});

describe('cost', () => {
  /** The SQL statements that one request sends. */
  async function countQueries(path, headers) {
    const spy = jest.spyOn(sequelize.options, 'logging');
    try {
      const res = await call(path, headers);
      return { status: res.status, queries: spy.mock.calls.length };
    } finally {
      spy.mockRestore();
    }
  }

  test('the check needs one query besides the one of authenticate', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.superAdministrator);
    await join(user, await addOrganization(user)); // a second membership changes nothing
    const headers = tokenFor(user, organization);
    const alone = await countQueries('/verified', headers);
    const checked = await countQueries('/can/projects.create', headers);
    expect(alone).toEqual({ status: 200, queries: 1 });
    expect(checked).toEqual({ status: 200, queries: 2 });
  });

  test('a refusal needs no more queries', async () => {
    const { user, organization } = await addMember(BUILT_IN_ROLES.member);
    expect(await countQueries('/can/projects.create', tokenFor(user, organization))).toEqual({
      status: 403,
      queries: 2,
    });
  });
});
