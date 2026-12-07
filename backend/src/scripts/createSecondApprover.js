// Dev only: creates (or resets) a synthetic second user who can approve sub-activities, because the
// last editor of a sub-activity cannot approve it (DEC-042) and auth has no invitations yet.
// Run it only by hand: `npm run dev:second-approver -w backend -- [--organization <id>]`.
// It refuses to run outside NODE_ENV=development or on a *_test database. The password is written
// to backend/secrets/dev-second-approver.txt (git-ignored) and never printed.
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase } from '../config/sequelize.js';
import { env } from '../config/env.js';
import { Organization, OrganizationMember, Role, sequelize, User } from '../models/index.js';
import { hashPassword } from '../utils/password.js';

const ROLE_NAME = 'Project Manager'; // built-in role with planning.approve (planning seeder)
const SECRETS_FILE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../secrets/dev-second-approver.txt',
);

function organizationArgument(argv) {
  const index = argv.indexOf('--organization');
  if (index === -1) return null;
  const id = Number(argv[index + 1]);
  if (!Number.isInteger(id) || id < 1) throw new Error('--organization needs a numeric id');
  return id;
}

async function pickOrganization(requestedId) {
  if (requestedId) {
    const organization = await Organization.findByPk(requestedId);
    if (!organization) throw new Error(`No organization with id ${requestedId}`);
    return organization;
  }
  const organizations = await Organization.findAll({ attributes: ['id', 'name'], order: ['id'] });
  if (organizations.length === 1) return organizations[0];
  if (organizations.length === 0) throw new Error('No organization yet: sign up in the app first');
  const list = organizations.map(({ id, name }) => `  ${id}: ${name}`).join('\n');
  throw new Error(`Several organizations; choose one with --organization <id>:\n${list}`);
}

async function createSecondApprover(organization) {
  const email = `second-approver.org${organization.id}@example.test`;
  // 24 random bytes in base64url: 32 ascii characters, well within the 8..72 byte limit.
  const password = randomBytes(24).toString('base64url');
  const passwordHash = await hashPassword(password);
  const now = new Date();

  await sequelize.transaction(async (transaction) => {
    const role = await Role.findOne({
      where: { organizationId: null, name: ROLE_NAME },
      transaction,
    });
    if (!role) throw new Error(`Built-in role "${ROLE_NAME}" is missing: run the seeders first`);

    const [user] = await User.findOrCreate({
      where: { email },
      defaults: {
        email,
        passwordHash,
        firstName: 'Second',
        lastName: 'Approver',
        status: 'active',
        emailVerifiedAt: now,
        profileCompletedAt: now,
      },
      transaction,
    });
    // Running it again resets the password and unblocks the user.
    await user.update({ passwordHash, status: 'active' }, { transaction });

    const membership = await OrganizationMember.findOne({
      where: { userId: user.id, organizationId: organization.id },
      transaction,
    });
    if (membership) {
      await membership.update({ roleId: role.id, roleScopeId: 0 }, { transaction });
    } else {
      await OrganizationMember.create(
        { userId: user.id, organizationId: organization.id, roleId: role.id, roleScopeId: 0 },
        { transaction },
      );
    }
  });

  await mkdir(path.dirname(SECRETS_FILE), { recursive: true });
  await writeFile(
    SECRETS_FILE,
    `Dev-only second approver (synthetic). Do not commit.\nemail: ${email}\npassword: ${password}\n`,
    { mode: 0o600 },
  );
  return email;
}

async function main() {
  if (env.NODE_ENV !== 'development' || /_test$/i.test(env.DB_NAME)) {
    console.error('Refused: run this only with NODE_ENV=development on a non-test database.');
    return 1;
  }
  try {
    await connectDatabase();
    const organization = await pickOrganization(organizationArgument(process.argv.slice(2)));
    const email = await createSecondApprover(organization);
    console.log(
      `Second approver ready: ${email} (${ROLE_NAME}) in organization ${organization.id}.`,
    );
    console.log(`Password: read it in ${SECRETS_FILE}`);
    return 0;
  } catch (error) {
    console.error(error.message);
    return 1;
  } finally {
    await sequelize.close();
  }
}

process.exitCode = await main();
