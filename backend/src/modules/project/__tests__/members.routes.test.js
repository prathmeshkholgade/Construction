import {
  authMessages as am,
  commonMessages,
  partnerContactMessages as cm,
  partnerMessages as pm,
} from '@construction/shared';
import {
  AssignedPerson,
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

// PROJ-008: Add Member, Edit Member, deactivate and activate members.
const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

/** A partner on two projects; its primary contact assigned on the first. */
async function setUp() {
  const context = await api.addOrganization();
  const { organization, owner } = context;
  const project = await createProject(undefined, organization, owner);
  const otherProject = await createProject(undefined, organization, owner, { codeNumber: 2 });
  const partner = await createPartner(undefined, organization, owner, {}, { fullName: 'Rajesh' });
  const projectPartner = await createProjectPartner(undefined, project, partner);
  const otherProjectPartner = await createProjectPartner(undefined, otherProject, partner);
  const primary = await PartnerContact.findByPk(partner.primaryContactId);
  const primaryMember = await createAssignedPerson(undefined, projectPartner, primary, {
    projectRole: 'Site Lead',
  });
  return {
    ...context,
    project,
    otherProject,
    partner,
    projectPartner,
    otherProjectPartner,
    primary,
    primaryMember,
  };
}
const base = (project, partner) =>
  `/api/projects/${project.id ?? project}/partners/${partner.id ?? partner}`;
const memberUrl = (project, partner, member) =>
  `${base(project, partner)}/members/${member.id ?? member}`;
const addMember = (token, project, partner, body) =>
  api
    .call(token)
    .post(`${base(project, partner)}/members`)
    .send(body);
const NEW = {
  contact: { fullName: 'Meera Shah', email: 'meera@apex.test', designation: 'Engineer' },
  projectRole: 'QA',
};
const EDIT = {
  contact: {
    fullName: 'Rajesh Kumar',
    email: 'rajesh.k@apex.test',
    phoneCountry: 'IN',
    phoneNumber: '9876543210',
  },
  projectRole: 'Project Head',
};

describe('GET .../partners/:partnerId/contacts/available', () => {
  test("lists the partner's contacts not assigned on this project, by full name", async () => {
    const { token, project, partner, otherProjectPartner } = await setUp();
    const zoya = await createPartnerContact(undefined, partner, { fullName: 'Zoya' });
    const amit = await createPartnerContact(undefined, partner, {
      fullName: 'Amit',
      designation: 'Engineer',
    });
    // Assigned on the other project only: still available here.
    await createAssignedPerson(undefined, otherProjectPartner, zoya);
    const res = await api.call(token).get(`${base(project, partner)}/contacts/available`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      { id: amit.id, fullName: 'Amit', email: amit.email, designation: 'Engineer' },
      { id: zoya.id, fullName: 'Zoya', email: zoya.email, designation: null },
    ]);
  });

  test('a partner not on this project is a 404', async () => {
    const { token, organization, owner, partner } = await setUp();
    const third = await createProject(undefined, organization, owner, { codeNumber: 3 });
    const res = await api.call(token).get(`${base(third, partner)}/contacts/available`);
    expect(res.body).toEqual(errorBody('NOT_FOUND'));
  });
});

describe('POST .../partners/:partnerId/members', () => {
  test('adds a new contact with its project role and returns the Member', async () => {
    const { token, project, partner } = await setUp();
    const res = await addMember(token, project, partner, NEW);
    expect(res.status).toBe(201);
    const contact = await PartnerContact.findOne({
      where: { partnerId: partner.id, email: 'meera@apex.test' },
    });
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      contactId: contact.id,
      fullName: 'Meera Shah',
      email: 'meera@apex.test',
      phoneCountry: null,
      phoneNumber: null,
      designation: 'Engineer',
      projectRole: 'QA',
      status: 'active',
      isPrimary: false,
    });
  });

  test('adds an existing contact of the partner', async () => {
    const { token, project, partner, otherProjectPartner } = await setUp();
    const amit = await createPartnerContact(undefined, partner, { fullName: 'Amit' });
    await createAssignedPerson(undefined, otherProjectPartner, amit);
    const res = await addMember(token, project, partner, { contactId: amit.id, projectRole: 'QA' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      contactId: amit.id,
      fullName: 'Amit',
      projectRole: 'QA',
    });
  });

  test('the primary contact, added again on another project, is marked primary', async () => {
    const { token, otherProject, partner, primary } = await setUp();
    const res = await addMember(token, otherProject, partner, {
      contactId: primary.id,
      projectRole: 'Lead',
    });
    expect(res.body.data.isPrimary).toBe(true);
  });

  test('a contact of another partner, or one that does not exist, is a 422 on contactId', async () => {
    const { token, project, partner, organization, owner } = await setUp();
    const other = await createPartner(undefined, organization, owner, { codeNumber: 2 });
    for (const contactId of [other.primaryContactId, 4294967295]) {
      const res = await addMember(token, project, partner, { contactId, projectRole: 'QA' });
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { contactId: [cm.contactId.invalid] }),
      );
    }
  });

  test('a contact already assigned is a 422, also when two requests race', async () => {
    const { token, project, partner, primary } = await setUp();
    const already = await addMember(token, project, partner, {
      contactId: primary.id,
      projectRole: 'QA',
    });
    const fields = { contactId: [cm.contactId.alreadyAssigned] };
    expect(already.body).toEqual(errorBody('VALIDATION_ERROR', fields));

    const amit = await createPartnerContact(undefined, partner);
    const body = { contactId: amit.id, projectRole: 'QA' };
    const results = await Promise.all([
      addMember(token, project, partner, body),
      addMember(token, project, partner, body),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 422]);
    expect(results.find(({ status }) => status === 422).body).toEqual(
      errorBody('VALIDATION_ERROR', fields),
    );
    expect(await AssignedPerson.count({ where: { partnerContactId: amit.id } })).toBe(1);
  });

  test('a new contact whose email the partner already has is a 422 on contact.email', async () => {
    const { token, project, partner, primary } = await setUp();
    const res = await addMember(token, project, partner, {
      ...NEW,
      contact: { ...NEW.contact, email: primary.email.toUpperCase() },
    });
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { 'contact.email': [cm.emailTaken] }));
    expect(await PartnerContact.count({ where: { partnerId: partner.id } })).toBe(1);
  });

  test('adding while the partner is inactive here is a 409 and nothing is saved', async () => {
    const { token, project, partner, projectPartner } = await setUp();
    await projectPartner.update({ status: 'inactive' });
    const res = await addMember(token, project, partner, NEW);
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      error: { code: 'PROJECT_PARTNER_INACTIVE', message: pm.inactiveOnProject },
    });
    expect(await PartnerContact.count({ where: { partnerId: partner.id } })).toBe(1);
  });

  describe('validation: the same shared messages as the form', () => {
    test.each([
      ['_form', { projectRole: 'QA' }, cm.choice],
      ['_form', { contactId: 1, contact: NEW.contact, projectRole: 'QA' }, cm.choice],
      ['contactId', { contactId: 'x', projectRole: 'QA' }, cm.contactId.invalid],
      ['contact', { contact: 'Meera', projectRole: 'QA' }, cm.contact.required],
      [
        'contact.fullName',
        { ...NEW, contact: { ...NEW.contact, fullName: '' } },
        cm.fullName.required,
      ],
      ['contact.email', { ...NEW, contact: { ...NEW.contact, email: 'x' } }, am.email.invalid],
      [
        'contact.designation',
        { ...NEW, contact: { ...NEW.contact, designation: 'a'.repeat(101) } },
        cm.designation.max,
      ],
      ['projectRole', { ...NEW, projectRole: '' }, cm.projectRole.required],
      ['projectRole', { ...NEW, projectRole: 'a'.repeat(101) }, cm.projectRole.max],
    ])('%s: %j', async (field, body, message) => {
      const { token, project, partner } = await setUp();
      const res = await addMember(token, project, partner, body);
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message].flat() }));
    });
  });
});

describe('PUT and PATCH .../members/:memberId', () => {
  test('edit saves the contact details and the role; the details change on every project', async () => {
    const { token, project, otherProject, partner, otherProjectPartner, primary, primaryMember } =
      await setUp();
    const elsewhere = await createAssignedPerson(undefined, otherProjectPartner, primary, {
      projectRole: 'Advisor',
    });
    const res = await api
      .call(token)
      .put(memberUrl(project, partner, primaryMember))
      .send(EDIT);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      id: primaryMember.id,
      contactId: primary.id,
      fullName: 'Rajesh Kumar',
      email: 'rajesh.k@apex.test',
      phoneCountry: 'IN',
      phoneNumber: '9876543210',
      designation: null,
      projectRole: 'Project Head',
      status: 'active',
      isPrimary: true,
    });
    const other = await api.call(token).get(base(otherProject, partner));
    expect(other.body.data.members).toEqual([
      expect.objectContaining({
        id: elsewhere.id,
        fullName: 'Rajesh Kumar',
        projectRole: 'Advisor',
      }),
    ]);
  });

  test("edit refuses an email of another of the partner's contacts", async () => {
    const { token, project, partner, primaryMember } = await setUp();
    await createPartnerContact(undefined, partner, { email: 'taken@apex.test' });
    const res = await api
      .call(token)
      .put(memberUrl(project, partner, primaryMember))
      .send({ ...EDIT, contact: { ...EDIT.contact, email: 'taken@apex.test' } });
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { 'contact.email': [cm.emailTaken] }));
  });

  test.each([
    ['contact', { projectRole: 'QA' }, cm.contact.required],
    [
      'contact.fullName',
      { ...EDIT, contact: { ...EDIT.contact, fullName: '' } },
      cm.fullName.required,
    ],
    [
      'contact.fullName',
      { ...EDIT, contact: { ...EDIT.contact, fullName: 'a'.repeat(101) } },
      cm.fullName.max,
    ],
    ['contact.email', { ...EDIT, contact: { ...EDIT.contact, email: '' } }, am.email.required],
    ['contact.email', { ...EDIT, contact: { ...EDIT.contact, email: 'x' } }, am.email.invalid],
    [
      'contact.email',
      { ...EDIT, contact: { ...EDIT.contact, email: `${'a'.repeat(250)}@x.test` } },
      [am.email.max, am.email.invalid],
    ],
    [
      'contact.phoneNumber',
      { ...EDIT, contact: { ...EDIT.contact, phoneNumber: '1' } },
      am.phoneNumber.invalid,
    ],
    [
      'contact.phoneCountry',
      { ...EDIT, contact: { ...EDIT.contact, phoneCountry: undefined } },
      am.phoneCountry.invalid,
    ],
    [
      'contact.designation',
      { ...EDIT, contact: { ...EDIT.contact, designation: 'a'.repeat(101) } },
      cm.designation.max,
    ],
    [
      'contact.designation',
      { ...EDIT, contact: { ...EDIT.contact, designation: 5 } },
      cm.designation.invalid,
    ],
    ['projectRole', { ...EDIT, projectRole: ' ' }, cm.projectRole.required],
    ['projectRole', { ...EDIT, projectRole: 'a'.repeat(101) }, cm.projectRole.max],
    ['projectRole', { contact: EDIT.contact }, cm.projectRole.required],
    [
      'contact.contactId',
      { ...EDIT, contact: { ...EDIT.contact, contactId: 1 } },
      commonMessages.unknownField,
    ],
  ])('edit validation %s', async (field, body, message) => {
    const { token, project, partner, primaryMember } = await setUp();
    const res = await api
      .call(token)
      .put(memberUrl(project, partner, primaryMember))
      .send(body);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message].flat() }));
  });

  test('status: deactivate, activate, and the same status again', async () => {
    const { token, project, partner, primaryMember } = await setUp();
    const url = `${memberUrl(project, partner, primaryMember)}/status`;
    for (const status of ['inactive', 'inactive', 'active']) {
      const res = await api.call(token).patch(url).send({ status });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ id: primaryMember.id, status });
      expect((await AssignedPerson.findByPk(primaryMember.id)).status).toBe(status);
    }
    expect((await api.call(token).patch(url).send({ status: 'gone' })).body).toEqual(
      errorBody('VALIDATION_ERROR', { status: [pm.status.invalid] }),
    );
  });

  test('editing and status changes still work while the partner is inactive here', async () => {
    const { token, project, partner, projectPartner, primaryMember } = await setUp();
    await projectPartner.update({ status: 'inactive' });
    const url = memberUrl(project, partner, primaryMember);
    expect((await api.call(token).put(url).send(EDIT)).status).toBe(200);
    expect((await api.call(token).patch(`${url}/status`).send({ status: 'inactive' })).status).toBe(
      200,
    );
  });

  test('a member of another project partner is a 404 and nothing changes', async () => {
    const { token, project, partner, otherProjectPartner, primary, organization, owner } =
      await setUp();
    const elsewhere = await createAssignedPerson(undefined, otherProjectPartner, primary);
    // The member exists, but on the other project.
    const wrongProject = await api
      .call(token)
      .put(memberUrl(project, partner, elsewhere))
      .send(EDIT);
    expect(wrongProject.status).toBe(404);
    expect(wrongProject.body).toEqual(errorBody('NOT_FOUND'));
    // Another partner on the same project.
    const second = await createPartner(undefined, organization, owner, { codeNumber: 2 });
    await createProjectPartner(undefined, project, second);
    const wrongPartner = await api
      .call(token)
      .patch(`${memberUrl(project, second, elsewhere)}/status`)
      .send({ status: 'inactive' });
    expect(wrongPartner.body).toEqual(errorBody('NOT_FOUND'));
    expect(await AssignedPerson.findByPk(elsewhere.id)).toMatchObject({ status: 'active' });
    expect((await PartnerContact.findByPk(primary.id)).fullName).toBe('Rajesh');
  });
});

describe('permissions and organization scoping', () => {
  test('Administrator and Project Manager may do all of it; a Member gets 403 on each', async () => {
    const { project, partner, organization, primaryMember } = await setUp();
    for (const [i, role] of ['Administrator', 'Project Manager'].entries()) {
      const token = await api.tokenWithRole(organization, role);
      const res = await addMember(token, project, partner, {
        ...NEW,
        contact: { ...NEW.contact, email: `person${i}@apex.test` },
      });
      expect(res.status).toBe(201);
    }
    const member = await api.tokenWithRole(organization, 'Member');
    const url = memberUrl(project, partner, primaryMember);
    const calls = [
      api.call(member).get(`${base(project, partner)}/contacts/available`),
      addMember(member, project, partner, NEW),
      api.call(member).put(url).send(EDIT),
      api.call(member).patch(`${url}/status`).send({ status: 'inactive' }),
    ];
    for (const res of await Promise.all(calls)) {
      expect(res.body).toEqual(errorBody('FORBIDDEN'));
    }
    expect((await AssignedPerson.findByPk(primaryMember.id)).status).toBe('active');
  });

  test('another organization gets the same 404 as ids that do not exist', async () => {
    const victim = await setUp();
    const { token } = await setUp();
    const url = memberUrl(victim.project, victim.partner, victim.primaryMember);
    const results = await Promise.all([
      api.call(token).get(`${base(victim.project, victim.partner)}/contacts/available`),
      addMember(token, victim.project, victim.partner, NEW),
      api.call(token).put(url).send(EDIT),
      api.call(token).patch(`${url}/status`).send({ status: 'inactive' }),
      api
        .call(token)
        .put(memberUrl(victim.project, victim.partner, 4294967295))
        .send(EDIT),
    ]);
    for (const res of results) expect(res.body).toEqual(errorBody('NOT_FOUND'));
    expect(await ProjectPartner.count({ where: { partnerId: victim.partner.id } })).toBe(2);
    expect(await PartnerContact.count({ where: { partnerId: victim.partner.id } })).toBe(1);
    expect((await AssignedPerson.findByPk(victim.primaryMember.id)).status).toBe('active');
  });

  test('wrong ids get the shared message; no login is a 401', async () => {
    const { token, project, partner } = await setUp();
    const res = await api
      .call(token)
      .put(memberUrl(project, partner, 'x'))
      .send(EDIT);
    expect(res.body).toEqual(
      errorBody('VALIDATION_ERROR', { memberId: [commonMessages.id.invalid] }),
    );
    expect((await addMember('nope', project, partner, NEW)).status).toBe(401);
  });
});
