import { commonMessages } from '@construction/shared';
import { PartnerContact, sequelize } from '../../../models/index.js';
import {
  createAssignedPerson,
  createPartner,
  createPartnerContact,
  createProject,
  createProjectPartner,
} from '../../../test/factories.js';
import { createProjectApi, errorBody } from '../../../test/projectApi.js';

// PROJ-003: the Organizations table and Organization Detail.
const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

async function setUp() {
  const context = await api.addOrganization();
  const project = await createProject(undefined, context.organization, context.owner);
  return { ...context, project };
}

/** A partner on the project, its primary contact assigned (as the API does). */
async function addPartner({ organization, owner, project }, partnerChanges, role = 'architect') {
  const partner = await createPartner(undefined, organization, owner, partnerChanges, {
    fullName: 'Rajesh Kumar',
  });
  const projectPartner = await createProjectPartner(undefined, project, partner, {
    partnerRole: role,
  });
  const primary = await PartnerContact.findByPk(partner.primaryContactId);
  await createAssignedPerson(undefined, projectPartner, primary, { projectRole: 'Site Lead' });
  return { partner, projectPartner, primary };
}
const listUrl = (project) => `/api/projects/${project.id ?? project}/partners`;
const detailUrl = (project, partner) => `${listUrl(project)}/${partner.id ?? partner}`;

describe('GET /api/projects/:projectId/partners', () => {
  test('lists the partners in the order added, with the row shape and meta', async () => {
    const context = await setUp();
    const first = await addPartner(context, { codeNumber: 2, name: 'Zenith Consultants' });
    const second = await addPartner(
      context,
      { codeNumber: 1, name: 'Apex Builders', type: 'contractor' },
      'main_contractor',
    );
    await second.projectPartner.update({ status: 'inactive' });
    const extra = await createPartnerContact(undefined, first.partner, { fullName: 'Meera' });
    await createAssignedPerson(undefined, first.projectPartner, extra);
    const gone = await createPartnerContact(undefined, first.partner, { fullName: 'Old' });
    await createAssignedPerson(undefined, first.projectPartner, gone, { status: 'inactive' });

    const res = await api.call(context.token).get(listUrl(context.project));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      {
        partnerId: first.partner.id,
        code: 'PTR-002',
        name: 'Zenith Consultants',
        type: 'contractor',
        partnerRole: 'architect',
        status: 'active',
        primaryContact: {
          id: first.primary.id,
          fullName: 'Rajesh Kumar',
          email: first.primary.email,
        },
        activeMemberCount: 2,
      },
      expect.objectContaining({
        partnerId: second.partner.id,
        code: 'PTR-001',
        partnerRole: 'main_contractor',
        status: 'inactive',
        activeMemberCount: 1,
      }),
    ]);
    expect(res.body.meta).toEqual({ total: 2, activeCount: 1 });
  });

  test('a project without partners gives an empty list, and other projects are not listed', async () => {
    const context = await setUp();
    const other = await createProject(undefined, context.organization, context.owner, {
      codeNumber: 2,
    });
    await addPartner({ ...context, project: other });
    const res = await api.call(context.token).get(listUrl(context.project));
    expect(res.body).toEqual({ success: true, data: [], meta: { total: 0, activeCount: 0 } });
  });

  test('every role may read; a project of another organization is a 404', async () => {
    const context = await setUp();
    const member = await api.tokenWithRole(context.organization, 'Member');
    expect((await api.call(member).get(listUrl(context.project))).status).toBe(200);
    const stranger = await setUp();
    const res = await api.call(stranger.token).get(listUrl(context.project));
    expect(res.status).toBe(404);
    expect(res.body).toEqual(errorBody('NOT_FOUND'));
    expect((await api.call(stranger.token).get(listUrl(4294967295))).body).toEqual(res.body);
  });

  test('a wrong project id gets the shared message; no login is a 401', async () => {
    const { token, project } = await setUp();
    expect((await api.call(token).get(listUrl('abc'))).body).toEqual(
      errorBody('VALIDATION_ERROR', { projectId: [commonMessages.id.invalid] }),
    );
    expect((await api.call('nope').get(listUrl(project))).status).toBe(401);
  });
});

describe('GET /api/projects/:projectId/partners/:partnerId', () => {
  test('returns the partner detail with members, the primary first, then by name', async () => {
    const context = await setUp();
    const {
      partner,
      primary,
      projectPartner: pp,
    } = await addPartner(context, {
      phoneCountry: 'IN',
      phoneNumber: '9876543210',
      registeredAddress: '12 MP Nagar',
    });
    const zoya = await createPartnerContact(undefined, partner, { fullName: 'Zoya Khan' });
    const amit = await createPartnerContact(undefined, partner, {
      fullName: 'Amit Shah',
      designation: 'Engineer',
    });
    const zoyaMember = await createAssignedPerson(undefined, pp, zoya, { projectRole: 'QA' });
    const amitMember = await createAssignedPerson(undefined, pp, amit, {
      projectRole: 'Site Engineer',
      status: 'inactive',
    });

    const res = await api.call(context.token).get(detailUrl(context.project, partner));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      partnerId: partner.id,
      code: 'PTR-001',
      name: partner.name,
      type: 'contractor',
      partnerRole: 'architect',
      status: 'active',
      activeMemberCount: 2,
      email: 'office@partner.test',
      phoneCountry: 'IN',
      phoneNumber: '9876543210',
      city: 'Pune',
      country: 'IN',
      registeredAddress: '12 MP Nagar',
      primaryContact: {
        id: primary.id,
        fullName: 'Rajesh Kumar',
        email: primary.email,
        phoneCountry: null,
        phoneNumber: null,
        designation: null,
        projectRole: 'Site Lead',
      },
      members: [
        expect.objectContaining({
          contactId: primary.id,
          isPrimary: true,
          projectRole: 'Site Lead',
        }),
        {
          id: amitMember.id,
          contactId: amit.id,
          fullName: 'Amit Shah',
          email: amit.email,
          phoneCountry: null,
          phoneNumber: null,
          designation: 'Engineer',
          projectRole: 'Site Engineer',
          status: 'inactive',
          isPrimary: false,
        },
        expect.objectContaining({ id: zoyaMember.id, fullName: 'Zoya Khan', isPrimary: false }),
      ],
    });
  });

  test('the primary contact has no project role when it is not assigned here', async () => {
    const context = await setUp();
    const partner = await createPartner(undefined, context.organization, context.owner);
    await createProjectPartner(undefined, context.project, partner);
    const res = await api.call(context.token).get(detailUrl(context.project, partner));
    expect(res.body.data.primaryContact.projectRole).toBeNull();
    expect(res.body.data.members).toEqual([]);
  });

  test('a partner of the organization that is not on this project is a 404', async () => {
    const context = await setUp();
    const other = await createProject(undefined, context.organization, context.owner, {
      codeNumber: 2,
    });
    const { partner } = await addPartner({ ...context, project: other });
    const res = await api.call(context.token).get(detailUrl(context.project, partner));
    expect(res.status).toBe(404);
    expect(res.body).toEqual(errorBody('NOT_FOUND'));
  });

  test('another organization gets a 404; every role of this one may read', async () => {
    const context = await setUp();
    const { partner } = await addPartner(context);
    const member = await api.tokenWithRole(context.organization, 'Member');
    expect((await api.call(member).get(detailUrl(context.project, partner))).status).toBe(200);
    const stranger = await setUp();
    expect((await api.call(stranger.token).get(detailUrl(context.project, partner))).status).toBe(
      404,
    );
  });

  test('a wrong partner id gets the shared message', async () => {
    const { token, project } = await setUp();
    expect((await api.call(token).get(detailUrl(project, 'x'))).body).toEqual(
      errorBody('VALIDATION_ERROR', { partnerId: [commonMessages.id.invalid] }),
    );
  });
});
