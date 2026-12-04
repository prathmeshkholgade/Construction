import { randomBytes, randomUUID } from 'node:crypto';
import {
  EmailVerificationCode,
  Organization,
  OrganizationMember,
  PasswordReset,
  Project,
  RefreshToken,
  Role,
  Session,
  User,
} from '../models/index.js';

// Synthetic rows for database tests. Pass the test's transaction; overrides win over the defaults.
const randomHash = () => randomBytes(32).toString('hex');
const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000);

export const createUser = (transaction, overrides) =>
  User.create(
    { email: `${randomUUID()}@example.test`, firstName: 'Asha', ...overrides },
    { transaction },
  );

export const createOrganization = (transaction, owner, overrides) =>
  Organization.create(
    {
      ownerId: owner.id,
      name: 'Example Builders',
      type: 'company',
      businessEmail: 'office@example.test',
      contactPhoneCountry: 'IN',
      contactPhoneNumber: '9876543210',
      country: 'IN',
      state: 'Maharashtra',
      city: 'Pune',
      streetAddress: '1 Example Road',
      ...overrides,
    },
    { transaction },
  );

export const findBuiltInRole = (transaction, name) =>
  Role.findOne({ where: { organizationId: null, name }, transaction });

export const createMembership = (transaction, user, organization, role, overrides) =>
  OrganizationMember.create(
    {
      userId: user.id,
      organizationId: organization.id,
      roleId: role.id,
      roleScopeId: role.organizationId ?? 0,
      ...overrides,
    },
    { transaction },
  );

export const createSession = (transaction, user, overrides) =>
  Session.create({ userId: user.id, expiresAt: inOneHour(), ...overrides }, { transaction });

export const createRefreshToken = (transaction, session, overrides) =>
  RefreshToken.create(
    { sessionId: session.id, tokenHash: randomHash(), ...overrides },
    { transaction },
  );

export const createVerificationCode = (transaction, user, overrides) =>
  EmailVerificationCode.create(
    {
      userId: user.id,
      email: user.email,
      codeHash: randomHash(),
      expiresAt: inOneHour(),
      ...overrides,
    },
    { transaction },
  );

export const createPasswordReset = (transaction, user, overrides) =>
  PasswordReset.create(
    { userId: user.id, tokenHash: randomHash(), expiresAt: inOneHour(), ...overrides },
    { transaction },
  );

export const createProject = (transaction, organization, creator, overrides) =>
  Project.create(
    {
      organizationId: organization.id,
      createdByUserId: creator.id,
      codeNumber: 1,
      name: 'Example Tower',
      type: 'residential',
      location: 'Pune',
      value: '1000000.00',
      startDate: '2026-12-04',
      expectedCompletionDate: '2027-12-04',
      ...overrides,
    },
    { transaction },
  );
