import {
  authMessages as am,
  commonMessages,
  partnerContactMessages as cm,
  partnerMessages as pm,
} from '@construction/shared';
import { Partner, PartnerContact, ProjectPartner, sequelize } from '../../../models/index.js';
import { createPartner, createProject } from '../../../test/factories.js';
import { createProjectApi, errorBody } from '../../../test/projectApi.js';

// PROJ-004: Add Organization, a new partner on a project.
const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

const FORM = {
  name: 'Apex Builders',
  type: 'contractor',
  email: 'Office@Apex.test',
  phoneCountry: 'IN',
  phoneNumber: '9876543210',
  city: 'Bhopal',
  country: 'IN',
  registeredAddress: '12 MP Nagar',
  partnerRole: 'main_contractor',
  primaryContact: {
    fullName: 'Rajesh Kumar',
    email: 'rajesh@apex.test',
    designation: 'Director',
    projectRole: 'Site Lead',
  },
};

async function setUp() {
  const context = await api.addOrganization();
  const project = await createProject(undefined, context.organization, context.owner);
  return { ...context, project };
}
const url = (project) => `/api/projects/${project.id ?? project}/partners/new`;
const add = (token, project, body = FORM) => api.call(token).post(url(project)).send(body);
const partnersOf = (organization) => Partner.count({ where: { organizationId: organization.id } });

describe('POST /api/projects/:projectId/partners/new', () => {
  test('saves the partner, primary contact, place on the project and assignment, and returns the detail', async () => {
    const { token, project, organization, owner } = await setUp();
    const res = await add(token, project);
    expect(res.status).toBe(201);
    const partner = await Partner.findByPk(res.body.data.partnerId);
    expect(partner).toMatchObject({
      organizationId: organization.id,
      createdByUserId: owner.id,
      codeNumber: 1,
    });
    expect(res.body.data).toEqual({
      partnerId: partner.id,
      code: 'PTR-001',
      name: 'Apex Builders',
      type: 'contractor',
      partnerRole: 'main_contractor',
      status: 'active',
      activeMemberCount: 1,
      email: 'office@apex.test',
      phoneCountry: 'IN',
      phoneNumber: '9876543210',
      city: 'Bhopal',
      country: 'IN',
      registeredAddress: '12 MP Nagar',
      primaryContact: {
        id: partner.primaryContactId,
        fullName: 'Rajesh Kumar',
        email: 'rajesh@apex.test',
        phoneCountry: null,
        phoneNumber: null,
        designation: 'Director',
        projectRole: 'Site Lead',
      },
      members: [
        {
          id: expect.any(Number),
          contactId: partner.primaryContactId,
          fullName: 'Rajesh Kumar',
          email: 'rajesh@apex.test',
          phoneCountry: null,
          phoneNumber: null,
          designation: 'Director',
          projectRole: 'Site Lead',
          status: 'active',
          isPrimary: true,
        },
      ],
    });
  });

  test('optional fields may be left out; the project role is then empty', async () => {
    const { token, project } = await setUp();
    const res = await add(token, project, {
      name: 'Lean Firm',
      type: 'consultant',
      email: 'lean@firm.test',
      city: 'Pune',
      country: 'IN',
      partnerRole: 'architect',
      primaryContact: { fullName: 'Asha', email: 'asha@firm.test', projectRole: '' },
    });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      phoneCountry: null,
      phoneNumber: null,
      registeredAddress: null,
      primaryContact: { designation: null, projectRole: null },
    });
  });

  test('ten at the same moment get ten codes without a gap; another organization starts at PTR-001', async () => {
    const { token, project, organization } = await setUp();
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => add(token, project, { ...FORM, name: `Firm ${i}` })),
    );
    expect(results.map(({ status }) => status)).toEqual(Array(10).fill(201));
    expect(results.map(({ body }) => body.data.code).sort()).toEqual(
      Array.from({ length: 10 }, (_, i) => `PTR-${String(i + 1).padStart(3, '0')}`),
    );
    expect(await partnersOf(organization)).toBe(10);
    const other = await setUp();
    expect((await add(other.token, other.project)).body.data.code).toBe('PTR-001');
  });

  test('the next code follows the highest one in the organization', async () => {
    const { token, project, organization, owner } = await setUp();
    await createPartner(undefined, organization, owner, { codeNumber: 7 });
    expect((await add(token, project)).body.data.code).toBe('PTR-008');
  });

  test.each([
    ['the same name', 'Apex Builders'],
    ['another case', 'APEX builders'],
    ['accents', 'Âpex Buildérs'],
  ])(
    'a name already used in the organization (%s) is a 422 with the existing id',
    async (_case, name) => {
      const { token, project, organization, owner } = await setUp();
      const existing = await createPartner(undefined, organization, owner, {
        name: 'Apex Builders',
      });
      const res = await add(token, project, { ...FORM, name });
      expect(res.status).toBe(422);
      expect(res.body).toEqual({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: commonMessages.invalidInput,
          fields: { name: [pm.name.taken] },
          details: { existingPartnerId: existing.id },
        },
      });
      expect(await partnersOf(organization)).toBe(1);
    },
  );

  test('when the name check misses three times, the key still answers with the existing id', async () => {
    const { token, project, organization, owner } = await setUp();
    const existing = await createPartner(undefined, organization, owner, { name: 'Apex Builders' });
    // The check inside the lock finds nothing three times, so each attempt hits the unique key.
    const spy = jest
      .spyOn(Partner, 'findOne')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    const res = await add(token, project);
    spy.mockRestore();
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual({ name: [pm.name.taken] });
    expect(res.body.error.details).toEqual({ existingPartnerId: existing.id });
    expect(await partnersOf(organization)).toBe(1);
  });

  test('when the other partner is gone by the time of the lookup, the 422 has no details', async () => {
    const { token, project, organization, owner } = await setUp();
    await createPartner(undefined, organization, owner, { name: 'Apex Builders' });
    // Three misses inside the transaction, and a fourth for the lookup after it.
    const spy = jest.spyOn(Partner, 'findOne').mockResolvedValue(null);
    const res = await add(token, project);
    spy.mockRestore();
    expect(res.status).toBe(422);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { name: [pm.name.taken] }));
    expect(res.body.error).not.toHaveProperty('details');
  });

  test('the same name in another organization is allowed', async () => {
    const other = await setUp();
    await add(other.token, other.project);
    const { token, project } = await setUp();
    expect((await add(token, project)).status).toBe(201);
  });

  test('two requests with one new name at the same moment: one is saved, the other gets the 422', async () => {
    const { token, project, organization } = await setUp();
    const [first, second] = await Promise.all([add(token, project), add(token, project)]);
    expect([first.status, second.status].sort()).toEqual([201, 422]);
    const refused = first.status === 422 ? first : second;
    const saved = first.status === 201 ? first : second;
    expect(refused.body.error.details).toEqual({ existingPartnerId: saved.body.data.partnerId });
    expect(await partnersOf(organization)).toBe(1);
  });

  test('a failure after the partner insert saves nothing', async () => {
    const { token, project, organization } = await setUp();
    const email = `rollback-${project.id}@apex.test`;
    const spy = jest.spyOn(ProjectPartner, 'create').mockRejectedValueOnce(new Error('disk full'));
    const res = await add(token, project, {
      ...FORM,
      primaryContact: { ...FORM.primaryContact, email },
    });
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(await partnersOf(organization)).toBe(0);
    expect(await PartnerContact.count({ where: { email } })).toBe(0);
    expect(await ProjectPartner.count({ where: { projectId: project.id } })).toBe(0);
  });

  test('the organization, creator, code and status cannot be sent', async () => {
    const { token, project } = await setUp();
    for (const field of ['organizationId', 'createdByUserId', 'codeNumber', 'status']) {
      const res = await add(token, project, { ...FORM, [field]: 1 });
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { [field]: [commonMessages.unknownField] }),
      );
    }
  });

  describe('validation: the same shared messages as the form', () => {
    const contact = (changes) => ({ primaryContact: { ...FORM.primaryContact, ...changes } });
    test.each([
      ['name', { name: ' ' }, pm.name.required],
      ['name', { name: 'a'.repeat(151) }, pm.name.max],
      ['type', { type: 'bank' }, pm.type.invalid],
      ['email', { email: '' }, am.email.required],
      ['email', { email: 'not-an-email' }, am.email.invalid],
      ['phoneNumber', { phoneNumber: '12' }, am.phoneNumber.invalid],
      ['phoneCountry', { phoneCountry: 'XX' }, am.phoneCountry.invalid],
      ['city', { city: '' }, pm.city.required],
      ['city', { city: 'a'.repeat(101) }, pm.city.max],
      ['country', { country: 'Atlantis' }, pm.country.invalid],
      ['registeredAddress', { registeredAddress: 'a'.repeat(256) }, pm.registeredAddress.max],
      ['registeredAddress', { registeredAddress: 5 }, pm.registeredAddress.invalid],
      ['phoneCountry', { phoneCountry: undefined }, am.phoneCountry.invalid],
      ['email', { email: `${'a'.repeat(250)}@x.test` }, [am.email.max, am.email.invalid]],
      ['partnerRole', { partnerRole: 'owner' }, pm.partnerRole.invalid],
      ['primaryContact', { primaryContact: undefined }, pm.primaryContact.required],
      ['primaryContact.fullName', contact({ fullName: '' }), cm.fullName.required],
      ['primaryContact.fullName', contact({ fullName: 'a'.repeat(101) }), cm.fullName.max],
      ['primaryContact.email', contact({ email: 'x' }), am.email.invalid],
      ['primaryContact.designation', contact({ designation: 'a'.repeat(101) }), cm.designation.max],
      ['primaryContact.projectRole', contact({ projectRole: 'a'.repeat(101) }), cm.projectRole.max],
      ['primaryContact.projectRole', contact({ projectRole: 5 }), cm.projectRole.invalid],
      ['primaryContact.designation', contact({ designation: 5 }), cm.designation.invalid],
      [
        'primaryContact.phoneCountry',
        contact({ phoneNumber: '9876543210' }),
        am.phoneCountry.invalid,
      ],
    ])('%s: %j', async (field, changes, message) => {
      const { token, project, organization } = await setUp();
      const res = await add(token, project, { ...FORM, ...changes });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message].flat() }));
      expect(await partnersOf(organization)).toBe(0);
    });
  });
});

describe('permissions and organization scoping', () => {
  test('Administrator and Project Manager may add; a Member gets 403 and nothing is saved', async () => {
    const { project, organization } = await setUp();
    for (const [i, role] of ['Administrator', 'Project Manager'].entries()) {
      const token = await api.tokenWithRole(organization, role);
      expect((await add(token, project, { ...FORM, name: `Firm ${i}` })).status).toBe(201);
    }
    const member = await api.tokenWithRole(organization, 'Member');
    const res = await add(member, project, { ...FORM, name: 'Refused' });
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody('FORBIDDEN'));
    expect(await partnersOf(organization)).toBe(2);
  });

  test('a project of another organization and one that does not exist give the same 404', async () => {
    const other = await setUp();
    const { token, organization } = await setUp();
    const notOurs = await add(token, other.project);
    expect(notOurs.status).toBe(404);
    expect(notOurs.body).toEqual(errorBody('NOT_FOUND'));
    expect((await add(token, 4294967295)).body).toEqual(notOurs.body);
    expect(await partnersOf(organization)).toBe(0);
    expect(await partnersOf(other.organization)).toBe(0);
  });

  test('a wrong project id gets the shared message; no login is a 401', async () => {
    const { token, project } = await setUp();
    expect((await add(token, 'abc')).body).toEqual(
      errorBody('VALIDATION_ERROR', { projectId: [commonMessages.id.invalid] }),
    );
    expect((await add('nope', project)).status).toBe(401);
  });
});
