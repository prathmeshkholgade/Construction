import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import {
  createMembership,
  createOrganization,
  createPasswordReset,
  createProject,
  createRefreshToken,
  createSession,
  createUser,
  createVerificationCode,
  findBuiltInRole,
} from '../../test/factories.js';
import {
  EmailVerificationCode,
  OrganizationMember,
  PasswordReset,
  Permission,
  Project,
  RefreshToken,
  Role,
  RolePermission,
  sequelize,
  Session,
  User,
} from '../index.js';

// Every test runs in one transaction that is rolled back, so nothing is left behind.
let t;
beforeEach(async () => {
  t = await sequelize.transaction();
});
afterEach(() => t.rollback());
afterAll(() => sequelize.close());

const UNIQUE = { name: 'SequelizeUniqueConstraintError' };
const FOREIGN_KEY = { name: 'SequelizeForeignKeyConstraintError' };
const mysqlError = (code, text = '') => ({
  parent: expect.objectContaining({ code, sqlMessage: expect.stringContaining(text) }),
});
const check = (constraint) => mysqlError('ER_CHECK_CONSTRAINT_VIOLATED', constraint);

async function createOwnedOrganization() {
  const owner = await createUser(t);
  return { owner, organization: await createOrganization(t, owner) };
}

const createCustomRole = (organization) =>
  Role.create({ organizationId: organization.id, name: 'Site Engineer' }, { transaction: t });

describe('users', () => {
  test('an email is unique whatever its case', async () => {
    const { email } = await createUser(t);
    await expect(createUser(t, { email: email.toUpperCase() })).rejects.toMatchObject(UNIQUE);
  });

  test('a new user is active, unverified and has no password', async () => {
    const user = await (await createUser(t)).reload({ transaction: t });
    expect(user).toMatchObject({
      status: 'active',
      emailVerifiedAt: null,
      profileCompletedAt: null,
      passwordHash: null,
    });
  });

  test('an email of 254 characters fits and 255 does not', async () => {
    const email = `${randomUUID().padEnd(242, 'a')}@example.com`;
    expect(email).toHaveLength(254);
    await createUser(t, { email });
    await expect(createUser(t, { email: `a${email}` })).rejects.toMatchObject(
      mysqlError('ER_DATA_TOO_LONG', 'email'),
    );
  });

  test.each([{ phoneCountry: 'IN' }, { phoneNumber: '9876543210' }])(
    'half a phone number is refused: %o',
    async (phone) => {
      await expect(createUser(t, phone)).rejects.toMatchObject(check('chk_users_phone'));
    },
  );

  test('a profile cannot be complete without a last name and a phone', async () => {
    const complete = {
      lastName: 'Rao',
      phoneCountry: 'IN',
      phoneNumber: '9876543210',
      profileCompletedAt: new Date(),
    };
    await createUser(t, complete);
    await expect(createUser(t, { ...complete, lastName: null })).rejects.toMatchObject(
      check('chk_users_profile'),
    );
    await expect(
      createUser(t, { ...complete, phoneCountry: null, phoneNumber: null }),
    ).rejects.toMatchObject(check('chk_users_profile'));
  });

  test('a status outside the list is refused', async () => {
    const user = await createUser(t);
    await expect(
      sequelize.query("UPDATE users SET status = 'deleted' WHERE id = :id", {
        replacements: { id: user.id },
        transaction: t,
      }),
    ).rejects.toMatchObject(mysqlError('WARN_DATA_TRUNCATED', 'status'));
  });
});

describe('replacing an unverified account', () => {
  // The delete used by sign up and "change email" (db.md, "Replacing an unverified account").
  const replace = (user) =>
    User.destroy({
      where: { id: user.id, emailVerifiedAt: null, status: 'active' },
      transaction: t,
    });

  async function createAccountWithSecrets(overrides) {
    const user = await createUser(t, overrides);
    const session = await createSession(t, user);
    await createRefreshToken(t, session);
    await createPasswordReset(t, user);
    const code = await createVerificationCode(t, user);
    return { user, session, code };
  }

  test('its password, sessions, tokens, links and codes stop working', async () => {
    const { user, session, code } = await createAccountWithSecrets();
    expect(await replace(user)).toBe(1);

    const inTest = { transaction: t };
    expect(await User.findByPk(user.id, inTest)).toBeNull();
    expect(await Session.count({ where: { userId: user.id }, ...inTest })).toBe(0);
    expect(await RefreshToken.count({ where: { sessionId: session.id }, ...inTest })).toBe(0);
    expect(await PasswordReset.count({ where: { userId: user.id }, ...inTest })).toBe(0);
    // The code still counts for the hourly limit of the address, but can verify nobody.
    await code.reload(inTest);
    expect(code).toMatchObject({ userId: null, email: user.email });
  });

  test('the new account gets neither the old id nor the old codes', async () => {
    const { user } = await createAccountWithSecrets();
    await replace(user);
    const replacement = await createUser(t, { email: user.email });
    expect(replacement.id).not.toBe(user.id);
    expect(
      await EmailVerificationCode.count({ where: { userId: replacement.id }, transaction: t }),
    ).toBe(0);
  });

  test.each([
    ['verified', { emailVerifiedAt: new Date() }],
    ['blocked', { status: 'blocked' }],
  ])('a %s account is left alone', async (_name, overrides) => {
    const { user, session } = await createAccountWithSecrets(overrides);
    expect(await replace(user)).toBe(0);
    expect(await User.findByPk(user.id, { transaction: t })).not.toBeNull();
    expect(await Session.findByPk(session.id, { transaction: t })).not.toBeNull();
  });
});

describe('sessions, codes and links', () => {
  test('times keep their milliseconds, also in a comparison', async () => {
    const expiresAt = new Date('2026-12-04T10:00:00.123Z');
    const session = await createSession(t, await createUser(t), { expiresAt });
    await session.reload({ transaction: t });
    expect(session.expiresAt).toEqual(expiresAt);
    expect(session.rememberDevice).toBe(false);

    const countOpenAt = (now) =>
      Session.count({ where: { id: session.id, expiresAt: { [Op.gt]: now } }, transaction: t });
    expect(await countOpenAt(new Date('2026-12-04T10:00:00.122Z'))).toBe(1);
    expect(await countOpenAt(expiresAt)).toBe(0);
  });

  // Dates in `replacements` use the local time zone, so raw SQL must use `bind` (db.md).
  test('raw SQL compares times in UTC with milliseconds when it uses bind', async () => {
    const expiresAt = new Date('2026-12-04T10:00:00.123Z');
    const { id } = await createSession(t, await createUser(t), { expiresAt });
    const isExpiredAt = async (now) => {
      const [[row]] = await sequelize.query(
        'SELECT expires_at <= $now AS expired FROM sessions WHERE id = $id',
        { bind: { now, id }, transaction: t },
      );
      return Boolean(row.expired);
    };
    expect(await isExpiredAt(new Date('2026-12-04T10:00:00.122Z'))).toBe(false);
    expect(await isExpiredAt(expiresAt)).toBe(true);
  });

  test('a token hash exists once', async () => {
    const user = await createUser(t);
    const session = await createSession(t, user);
    const { tokenHash } = await createRefreshToken(t, session);
    await expect(createRefreshToken(t, session, { tokenHash })).rejects.toMatchObject(UNIQUE);

    const reset = await createPasswordReset(t, user);
    await expect(
      createPasswordReset(t, user, { tokenHash: reset.tokenHash }),
    ).rejects.toMatchObject(UNIQUE);
  });

  test('a code has at most 5 failed attempts', async () => {
    const code = await createVerificationCode(t, await createUser(t), { failedAttempts: 5 });
    await expect(code.increment('failedAttempts', { transaction: t })).rejects.toMatchObject(
      check('chk_email_verification_codes_failed_attempts'),
    );
  });

  test('deleting the active organization leaves the session open without one', async () => {
    const { owner, organization } = await createOwnedOrganization();
    const session = await createSession(t, owner, { organizationId: organization.id });
    await organization.destroy({ transaction: t });
    await session.reload({ transaction: t });
    expect(session.organizationId).toBeNull();
  });
});

describe('roles and memberships', () => {
  test('a built-in role name exists once, whatever its case', async () => {
    await expect(Role.create({ name: 'member' }, { transaction: t })).rejects.toMatchObject(UNIQUE);
  });

  test('a custom role name is unique inside its organization only', async () => {
    const first = await createOwnedOrganization();
    const second = await createOwnedOrganization();
    await createCustomRole(first.organization);
    await createCustomRole(second.organization);
    await expect(createCustomRole(first.organization)).rejects.toMatchObject(UNIQUE);
  });

  test('a user has one membership, so one role, per organization', async () => {
    const { owner, organization } = await createOwnedOrganization();
    await createMembership(t, owner, organization, await findBuiltInRole(t, 'Member'));
    await expect(
      createMembership(t, owner, organization, await findBuiltInRole(t, 'Administrator')),
    ).rejects.toMatchObject(UNIQUE);
  });

  test("a member can hold their own organization's custom role, but not another's", async () => {
    const own = await createOwnedOrganization();
    const other = await createOwnedOrganization();
    const ownRole = await createCustomRole(own.organization);
    const otherRole = await createCustomRole(other.organization);
    const join = (role, roleScopeId) =>
      createMembership(t, own.owner, own.organization, role, { roleScopeId });

    await expect(join(otherRole, other.organization.id)).rejects.toMatchObject(
      check('chk_organization_members_role_scope'),
    );
    await expect(join(otherRole, own.organization.id)).rejects.toMatchObject(FOREIGN_KEY);
    await expect(join(otherRole, 0)).rejects.toMatchObject(FOREIGN_KEY);
    await join(ownRole, own.organization.id);
  });

  test('a role can be deleted, with its permission list, once no member holds it', async () => {
    const { owner, organization } = await createOwnedOrganization();
    const role = await createCustomRole(organization);
    await role.addPermission(await Permission.findOne({ transaction: t }), { transaction: t });
    const membership = await createMembership(t, owner, organization, role);
    await expect(role.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);

    await membership.destroy({ transaction: t });
    await role.destroy({ transaction: t });
    expect(await RolePermission.count({ where: { roleId: role.id }, transaction: t })).toBe(0);
  });

  test('a permission that a role has cannot be deleted', async () => {
    const permission = await Permission.findOne({
      where: { name: 'projects.view' },
      transaction: t,
    });
    await expect(permission.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('projects', () => {
  test('a new project is in planning, at 0%, in INR, and keeps its exact value', async () => {
    const { owner, organization } = await createOwnedOrganization();
    const project = await createProject(t, organization, owner, { value: '9999999999999.99' });
    await project.reload({ transaction: t });
    expect(project).toMatchObject({
      status: 'planning',
      progressPercent: 0,
      currency: 'INR',
      value: '9999999999999.99',
      startDate: '2026-12-04',
    });
  });

  test('a code number is unique inside its organization only', async () => {
    const first = await createOwnedOrganization();
    const second = await createOwnedOrganization();
    await createProject(t, first.organization, first.owner);
    await createProject(t, second.organization, second.owner);
    await expect(createProject(t, first.organization, first.owner)).rejects.toMatchObject(UNIQUE);
  });

  test.each([
    ['chk_projects_value', { value: '0.00' }],
    ['chk_projects_value', { value: '-1.00' }],
    ['chk_projects_dates', { expectedCompletionDate: '2026-12-03' }],
    ['chk_projects_progress', { progressPercent: 101 }],
  ])('%s refuses %o', async (constraint, overrides) => {
    const { owner, organization } = await createOwnedOrganization();
    await expect(createProject(t, organization, owner, overrides)).rejects.toMatchObject(
      check(constraint),
    );
  });

  test('the limits themselves are accepted', async () => {
    const { owner, organization } = await createOwnedOrganization();
    const limits = {
      value: '0.01',
      expectedCompletionDate: '2026-12-04',
      progressPercent: 100,
    };
    const project = await createProject(t, organization, owner, limits);
    await project.reload({ transaction: t });
    expect(project).toMatchObject(limits);
  });

  test('the creator is required by the database and must be a user', async () => {
    const { owner, organization } = await createOwnedOrganization();
    const project = await createProject(t, organization, owner);
    const setCreator = (creatorId) =>
      sequelize.query('UPDATE projects SET created_by_user_id = :creatorId WHERE id = :id', {
        replacements: { creatorId, id: project.id },
        transaction: t,
      });
    await expect(setCreator(null)).rejects.toMatchObject(
      mysqlError('ER_BAD_NULL_ERROR', 'created_by_user_id'),
    );
    await expect(setCreator(4294967295)).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('a user who created a project cannot be deleted', async () => {
    const { organization } = await createOwnedOrganization();
    const creator = await createUser(t);
    const project = await createProject(t, organization, creator);
    await expect(creator.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
    await project.destroy({ transaction: t });
    await creator.destroy({ transaction: t });
    expect(await User.findByPk(creator.id, { transaction: t })).toBeNull();
  });
});

describe('business records block a delete', () => {
  test('of an owner', async () => {
    const { owner } = await createOwnedOrganization();
    await expect(owner.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('of a user with a membership', async () => {
    const { organization } = await createOwnedOrganization();
    const user = await createUser(t);
    await createMembership(t, user, organization, await findBuiltInRole(t, 'Member'));
    await expect(user.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });

  test.each([
    [
      'a member',
      async ({ owner, organization }) =>
        createMembership(t, owner, organization, await findBuiltInRole(t, 'Member')),
    ],
    ['a project', ({ owner, organization }) => createProject(t, organization, owner)],
    ['a custom role', ({ organization }) => createCustomRole(organization)],
  ])('of an organization with %s', async (_name, addRecord) => {
    const context = await createOwnedOrganization();
    await addRecord(context);
    await expect(context.organization.destroy({ transaction: t })).rejects.toMatchObject(
      FOREIGN_KEY,
    );
  });
});

describe('associations', () => {
  test('a membership loads its user, organization, role and permissions', async () => {
    const { owner, organization } = await createOwnedOrganization();
    const role = await findBuiltInRole(t, 'Project Manager');
    const { id } = await createMembership(t, owner, organization, role);
    const membership = await OrganizationMember.findByPk(id, {
      include: ['user', 'organization', { association: 'role', include: ['permissions'] }],
      transaction: t,
    });
    expect(membership.user.id).toBe(owner.id);
    expect(membership.organization.id).toBe(organization.id);
    expect(membership.role.permissions).toHaveLength(9);
  });

  test('a user loads everything that belongs to them', async () => {
    const { owner, organization } = await createOwnedOrganization();
    await createMembership(t, owner, organization, await findBuiltInRole(t, 'Member'));
    await createProject(t, organization, owner);
    await createRefreshToken(t, await createSession(t, owner, { organizationId: organization.id }));
    await createVerificationCode(t, owner);
    await createPasswordReset(t, owner);

    const user = await User.findByPk(owner.id, {
      include: [
        'memberships',
        'ownedOrganizations',
        'createdProjects',
        'emailVerificationCodes',
        'passwordResets',
        { association: 'sessions', include: ['refreshTokens', 'activeOrganization'] },
      ],
      transaction: t,
    });
    expect(user.memberships).toHaveLength(1);
    expect(user.ownedOrganizations).toHaveLength(1);
    expect(user.createdProjects).toHaveLength(1);
    expect(user.emailVerificationCodes).toHaveLength(1);
    expect(user.passwordResets).toHaveLength(1);
    expect(user.sessions[0].refreshTokens).toHaveLength(1);
    expect(user.sessions[0].activeOrganization.id).toBe(organization.id);
  });

  test('a project loads its creator and organization', async () => {
    const { owner, organization } = await createOwnedOrganization();
    const creator = await createUser(t);
    const { id } = await createProject(t, organization, creator);
    const project = await Project.findByPk(id, {
      include: ['createdBy', { association: 'organization', include: ['owner', 'projects'] }],
      transaction: t,
    });
    expect(project.createdBy.id).toBe(creator.id);
    expect(project.organization.owner.id).toBe(owner.id);
    expect(project.organization.projects).toHaveLength(1);
  });
});

describe('seeded roles and permissions', () => {
  test('each built-in role has exactly the permissions listed in db.md', async () => {
    const roles = await Role.findAll({
      where: { organizationId: null },
      include: ['permissions'],
      transaction: t,
    });
    const projectManager = [
      'members.view',
      'milestones.manage',
      'partners.manage',
      'planning.approve',
      'planning.manage',
      'project_structure.manage',
      'projects.create',
      'projects.edit',
      'projects.view',
    ];
    const administrator = ['members.manage', ...projectManager];
    expect(
      Object.fromEntries(
        roles.map((role) => [role.name, role.permissions.map(({ name }) => name).sort()]),
      ),
    ).toEqual({
      'Super Administrator': [
        ...administrator,
        'organization.transfer_ownership',
        'super_administrators.manage',
      ].sort(),
      Administrator: administrator,
      'Project Manager': projectManager,
      Member: ['projects.view'],
    });
  });

  test('Super Administrator has every permission there is', async () => {
    const role = await findBuiltInRole(t, 'Super Administrator');
    expect(await role.countPermissions({ transaction: t })).toBe(
      await Permission.count({ transaction: t }),
    );
  });
});
