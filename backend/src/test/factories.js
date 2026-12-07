import { randomBytes, randomUUID } from 'node:crypto';
import {
  AssignedPerson,
  EmailVerificationCode,
  Milestone,
  Organization,
  OrganizationMember,
  Partner,
  PartnerContact,
  PasswordReset,
  Project,
  ProjectPartner,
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

// Project module. A partner is never left without its primary contact: like the service, the
// factory creates the partner, its first contact and the pointer in the caller's transaction.
export async function createPartner(
  transaction,
  organization,
  creator,
  overrides,
  contactOverrides,
) {
  const partner = await Partner.create(
    {
      organizationId: organization.id,
      createdByUserId: creator.id,
      codeNumber: 1,
      name: `Partner ${randomUUID()}`,
      type: 'contractor',
      email: 'office@partner.test',
      city: 'Pune',
      country: 'IN',
      ...overrides,
    },
    { transaction },
  );
  const contact = await createPartnerContact(transaction, partner, contactOverrides);
  await partner.update({ primaryContactId: contact.id }, { transaction });
  return partner;
}

export const createPartnerContact = (transaction, partner, overrides) =>
  PartnerContact.create(
    {
      partnerId: partner.id,
      fullName: 'Ravi Kumar',
      email: `${randomUUID()}@partner.test`,
      ...overrides,
    },
    { transaction },
  );

export const createProjectPartner = (transaction, project, partner, overrides) =>
  ProjectPartner.create(
    {
      organizationId: project.organizationId,
      projectId: project.id,
      partnerId: partner.id,
      partnerRole: 'main_contractor',
      ...overrides,
    },
    { transaction },
  );

export const createAssignedPerson = (transaction, projectPartner, contact, overrides) =>
  AssignedPerson.create(
    {
      projectPartnerId: projectPartner.id,
      partnerId: projectPartner.partnerId,
      partnerContactId: contact.id,
      ...overrides,
    },
    { transaction },
  );

export const createMilestone = (transaction, project, overrides) =>
  Milestone.create(
    {
      projectId: project.id,
      gateNumber: 1,
      name: 'Foundation Completion',
      plannedDate: '2027-03-01',
      status: 'upcoming',
      ...overrides,
    },
    { transaction },
  );
