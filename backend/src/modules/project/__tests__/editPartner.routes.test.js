import {
  authMessages as am,
  commonMessages,
  partnerContactMessages as cm,
  partnerMessages as pm,
} from '@construction/shared';
import {
  AssignedPerson,
  Organization,
  Partner,
  PartnerContact,
  ProjectPartner,
  sequelize,
} from '../../../models/index.js';
import {
  createAssignedPerson,
  createPartner,
  createPartnerContact,
  createProject,
  createProjectPartner,
} from '../../../test/factories.js';
import { createProjectApi, errorBody } from '../../../test/projectApi.js';

// PROJ-006: Edit Organization.
const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

/** A partner on two projects of one organization, its primary contact assigned on the first. */
async function setUp() {
  const context = await api.addOrganization();
  const { organization, owner } = context;
  const project = await createProject(undefined, organization, owner);
  const otherProject = await createProject(undefined, organization, owner, { codeNumber: 2 });
  const partner = await createPartner(undefined, organization, owner, { name: 'Apex Builders' });
  const projectPartner = await createProjectPartner(undefined, project, partner, {
    partnerRole: 'architect',
  });
  await createProjectPartner(undefined, otherProject, partner, { partnerRole: 'subcontractor' });
  const primary = await PartnerContact.findByPk(partner.primaryContactId);
  await createAssignedPerson(undefined, projectPartner, primary, { projectRole: 'Site Lead' });
  const form = {
    name: 'Apex Builders India',
    type: 'consultant',
    email: 'new@apex.test',
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
    city: 'Indore',
    country: 'IN',
    registeredAddress: '1 Ring Road',
    partnerRole: 'main_contractor',
    primaryContactId: primary.id,
    primaryContact: {
      fullName: 'Rajesh K',
      email: 'rajesh@apex.test',
      designation: 'Director',
    },
  };
  return { ...context, project, otherProject, partner, projectPartner, primary, form };
}
const url = (project, partner) =>
  `/api/projects/${project.id ?? project}/partners/${partner.id ?? partner}`;
/** The organization is suspended between authorize and the locked read inside the transaction. */
function suspendDuringTransaction() {
  const real = Organization.findByPk.bind(Organization);
  return jest
    .spyOn(Organization, 'findByPk')
    .mockImplementation((id, options) =>
      options?.lock ? Promise.resolve({ id, status: 'suspended' }) : real(id, options),
    );
}
const edit = (token, project, partner, body) =>
  api.call(token).put(url(project, partner)).send(body);

describe('PUT /api/projects/:projectId/partners/:partnerId', () => {
  test('saves the partner, its role here and the primary contact, and returns the detail', async () => {
    const { token, project, partner, primary, form } = await setUp();
    const res = await edit(token, project, partner, form);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      partnerId: partner.id,
      code: 'PTR-001',
      name: 'Apex Builders India',
      type: 'consultant',
      partnerRole: 'main_contractor',
      email: 'new@apex.test',
      phoneCountry: 'IN',
      phoneNumber: '9876543210',
      city: 'Indore',
      registeredAddress: '1 Ring Road',
      primaryContact: {
        id: primary.id,
        fullName: 'Rajesh K',
        email: 'rajesh@apex.test',
        designation: 'Director',
        projectRole: 'Site Lead',
      },
    });
  });

  test('the change shows on every project; the role on the other project is unchanged', async () => {
    const { token, project, otherProject, partner, form } = await setUp();
    await edit(token, project, partner, form);
    const res = await api.call(token).get(url(otherProject, partner));
    expect(res.body.data).toMatchObject({
      name: 'Apex Builders India',
      city: 'Indore',
      partnerRole: 'subcontractor',
      primaryContact: { fullName: 'Rajesh K' },
    });
  });

  test('switching the primary contact saves its details and changes no assignment', async () => {
    const { token, project, partner, primary, form } = await setUp();
    const other = await createPartnerContact(undefined, partner, { fullName: 'Meera' });
    const res = await edit(token, project, partner, {
      ...form,
      primaryContactId: other.id,
      primaryContact: {
        fullName: 'Meera Shah',
        email: 'meera@apex.test',
        phoneCountry: 'IN',
        phoneNumber: '9123456780',
      },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.primaryContact).toEqual({
      id: other.id,
      fullName: 'Meera Shah',
      email: 'meera@apex.test',
      phoneCountry: 'IN',
      phoneNumber: '9123456780',
      designation: null,
      projectRole: null, // not assigned here
    });
    expect((await Partner.findByPk(partner.id)).primaryContactId).toBe(other.id);
    // The old primary keeps its details and its assignment; the new one gets none.
    expect((await PartnerContact.findByPk(primary.id)).fullName).toBe(primary.fullName);
    expect(res.body.data.members).toEqual([
      expect.objectContaining({ contactId: primary.id, isPrimary: false, status: 'active' }),
    ]);
    expect(await AssignedPerson.count({ where: { partnerId: partner.id } })).toBe(1);
  });

  test('a primary contact that is not a contact of this partner is a 422 and nothing changes', async () => {
    const { token, project, partner, organization, owner, form } = await setUp();
    const otherPartner = await createPartner(undefined, organization, owner, { codeNumber: 2 });
    for (const primaryContactId of [otherPartner.primaryContactId, 4294967295]) {
      const res = await edit(token, project, partner, { ...form, primaryContactId });
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { primaryContactId: [pm.primaryContactId.invalid] }),
      );
    }
    expect((await Partner.findByPk(partner.id)).name).toBe('Apex Builders');
  });

  test('the primary contact is never set to empty', async () => {
    const { token, project, partner, form } = await setUp();
    const res = await edit(token, project, partner, { ...form, primaryContactId: null });
    expect(res.body).toEqual(
      errorBody('VALIDATION_ERROR', { primaryContactId: [pm.primaryContactId.invalid] }),
    );
  });

  test('a name used by another partner is a 422 with its id; the own name, in another case, is fine', async () => {
    const { token, project, partner, organization, owner, form } = await setUp();
    const other = await createPartner(undefined, organization, owner, {
      codeNumber: 2,
      name: 'Zenith',
    });
    const res = await edit(token, project, partner, { ...form, name: 'ZENITH' });
    expect(res.status).toBe(422);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: commonMessages.invalidInput,
      fields: { name: [pm.name.taken] },
      details: { existingPartnerId: other.id },
    });
    expect((await edit(token, project, partner, { ...form, name: 'APEX BUILDERS' })).status).toBe(
      200,
    );
  });

  test('two partners renamed to one name at the same moment: one is saved, the other gets its id', async () => {
    const { token, project, partner, organization, owner, form } = await setUp();
    const second = await createPartner(undefined, organization, owner, { codeNumber: 2 });
    await createProjectPartner(undefined, project, second);
    const [first, other] = await Promise.all([
      edit(token, project, partner, { ...form, name: 'Same Name' }),
      edit(token, project, second, {
        ...form,
        name: 'Same Name',
        primaryContactId: second.primaryContactId,
        primaryContact: { fullName: 'Asha', email: 'asha@second.test' },
      }),
    ]);
    expect([first.status, other.status].sort()).toEqual([200, 422]);
    const [saved, refused] = first.status === 200 ? [partner, other] : [second, first];
    expect(refused.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: commonMessages.invalidInput,
      fields: { name: [pm.name.taken] },
      details: { existingPartnerId: saved.id },
    });
  });

  test('an organization suspended during the request is refused and nothing changes', async () => {
    const { token, project, partner, form } = await setUp();
    const spy = suspendDuringTransaction();
    const res = await edit(token, project, partner, form);
    spy.mockRestore();
    expect(res.body).toEqual(errorBody('ORGANIZATION_SUSPENDED'));
    expect((await Partner.findByPk(partner.id)).name).toBe('Apex Builders');
  });

  test('an email used by another contact of the partner is a 422 on primaryContact.email', async () => {
    const { token, project, partner, form } = await setUp();
    await createPartnerContact(undefined, partner, { email: 'taken@apex.test' });
    const res = await edit(token, project, partner, {
      ...form,
      primaryContact: { ...form.primaryContact, email: 'Taken@apex.test' },
    });
    expect(res.body).toEqual(
      errorBody('VALIDATION_ERROR', { 'primaryContact.email': [cm.emailTaken] }),
    );
    expect((await Partner.findByPk(partner.id)).name).toBe('Apex Builders');
  });

  test('the code, organization and status cannot be sent', async () => {
    const { token, project, partner, form } = await setUp();
    for (const field of ['codeNumber', 'organizationId', 'status']) {
      const res = await edit(token, project, partner, { ...form, [field]: 1 });
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { [field]: [commonMessages.unknownField] }),
      );
    }
  });

  describe('validation: the same shared messages as the form', () => {
    const contact = (form, changes) => ({
      primaryContact: { ...form.primaryContact, ...changes },
    });
    test.each([
      ['name', () => ({ name: '' }), pm.name.required],
      ['name', () => ({ name: 'a'.repeat(151) }), pm.name.max],
      ['city', () => ({ city: 'a'.repeat(101) }), pm.city.max],
      [
        'registeredAddress',
        () => ({ registeredAddress: 'a'.repeat(256) }),
        pm.registeredAddress.max,
      ],
      ['registeredAddress', () => ({ registeredAddress: 5 }), pm.registeredAddress.invalid],
      ['phoneNumber', () => ({ phoneNumber: '12' }), am.phoneNumber.invalid],
      ['phoneCountry', () => ({ phoneCountry: undefined }), am.phoneCountry.invalid],
      [
        'primaryContact.fullName',
        (f) => contact(f, { fullName: 'a'.repeat(101) }),
        cm.fullName.max,
      ],
      [
        'primaryContact.designation',
        (f) => contact(f, { designation: 'a'.repeat(101) }),
        cm.designation.max,
      ],
      ['primaryContact.designation', (f) => contact(f, { designation: 5 }), cm.designation.invalid],
      ['type', () => ({ type: 'bank' }), pm.type.invalid],
      ['email', () => ({ email: 'x' }), am.email.invalid],
      ['city', () => ({ city: ' ' }), pm.city.required],
      ['country', () => ({ country: '' }), pm.country.invalid],
      ['partnerRole', () => ({ partnerRole: undefined }), pm.partnerRole.invalid],
      ['primaryContactId', () => ({ primaryContactId: 'x' }), pm.primaryContactId.invalid],
      ['primaryContact', () => ({ primaryContact: undefined }), pm.primaryContact.required],
      ['primaryContact.fullName', (f) => contact(f, { fullName: '' }), cm.fullName.required],
      ['primaryContact.email', (f) => contact(f, { email: '' }), am.email.required],
      [
        'primaryContact.phoneNumber',
        (f) => contact(f, { phoneCountry: 'IN', phoneNumber: '1' }),
        am.phoneNumber.invalid,
      ],
      [
        'primaryContact.projectRole',
        (f) => contact(f, { projectRole: 'Lead' }),
        commonMessages.unknownField,
      ],
    ])('%s', async (field, changes, message) => {
      const { token, project, partner, form } = await setUp();
      const res = await edit(token, project, partner, { ...form, ...changes(form) });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
    });
  });
});

describe('permissions and organization scoping', () => {
  test('Administrator and Project Manager may edit; a Member gets 403 and nothing changes', async () => {
    const { project, partner, organization, form } = await setUp();
    for (const role of ['Administrator', 'Project Manager']) {
      const token = await api.tokenWithRole(organization, role);
      expect((await edit(token, project, partner, form)).status).toBe(200);
    }
    const member = await api.tokenWithRole(organization, 'Member');
    const res = await edit(member, project, partner, { ...form, name: 'Refused' });
    expect(res.body).toEqual(errorBody('FORBIDDEN'));
    expect((await Partner.findByPk(partner.id)).name).toBe(form.name);
  });

  test('a partner not on this project, or of another organization, is a 404 and nothing changes', async () => {
    const { token, organization, owner, partner, form } = await setUp();
    const third = await createProject(undefined, organization, owner, { codeNumber: 3 });
    const notOnProject = await edit(token, third, partner, form);
    expect(notOnProject.status).toBe(404);
    expect(notOnProject.body).toEqual(errorBody('NOT_FOUND'));

    const stranger = await setUp();
    const foreignPartner = await edit(token, third, stranger.partner, form);
    expect(foreignPartner.body).toEqual(notOnProject.body);
    const foreignProject = await edit(token, stranger.project, stranger.partner, form);
    expect(foreignProject.body).toEqual(notOnProject.body);
    expect((await edit(token, third, 4294967295, form)).body).toEqual(notOnProject.body);
    expect((await Partner.findByPk(partner.id)).name).toBe('Apex Builders');
    expect((await Partner.findByPk(stranger.partner.id)).name).toBe('Apex Builders');
    expect(
      (
        await ProjectPartner.findOne({
          where: { partnerId: stranger.partner.id, projectId: stranger.project.id },
        })
      ).partnerRole,
    ).toBe('architect');
  });

  test('wrong ids get the shared message; no login is a 401', async () => {
    const { token, project, partner, form } = await setUp();
    expect((await edit(token, project, 'x', form)).body).toEqual(
      errorBody('VALIDATION_ERROR', { partnerId: [commonMessages.id.invalid] }),
    );
    expect((await edit('nope', project, partner, form)).status).toBe(401);
  });
});
