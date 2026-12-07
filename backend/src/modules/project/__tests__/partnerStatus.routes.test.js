import { commonMessages, partnerMessages as pm } from '@construction/shared';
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

// PROJ-007: deactivate and activate a partner on one project.
const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

async function setUp() {
  const context = await api.addOrganization();
  const { organization, owner } = context;
  const project = await createProject(undefined, organization, owner);
  const otherProject = await createProject(undefined, organization, owner, { codeNumber: 2 });
  const partner = await createPartner(undefined, organization, owner);
  const projectPartner = await createProjectPartner(undefined, project, partner);
  const elsewhere = await createProjectPartner(undefined, otherProject, partner);
  const primary = await PartnerContact.findByPk(partner.primaryContactId);
  await createAssignedPerson(undefined, projectPartner, primary);
  const gone = await createPartnerContact(undefined, partner);
  await createAssignedPerson(undefined, projectPartner, gone, { status: 'inactive' });
  return { ...context, project, partner, projectPartner, elsewhere };
}
const url = (project, partner) =>
  `/api/projects/${project.id ?? project}/partners/${partner.id ?? partner}/status`;
const setStatus = (token, project, partner, status) =>
  api.call(token).patch(url(project, partner)).send({ status });
const statusOf = async (row) => (await ProjectPartner.findByPk(row.id)).status;

describe('PATCH /api/projects/:projectId/partners/:partnerId/status', () => {
  test('deactivates on this project only and returns the row; members keep their status', async () => {
    const { token, project, partner, projectPartner, elsewhere } = await setUp();
    const res = await setStatus(token, project, partner, 'inactive');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      partnerId: partner.id,
      code: 'PTR-001',
      name: partner.name,
      type: 'contractor',
      partnerRole: 'main_contractor',
      status: 'inactive',
      primaryContact: expect.objectContaining({ id: partner.primaryContactId }),
      activeMemberCount: 1,
    });
    expect(await statusOf(projectPartner)).toBe('inactive');
    expect(await statusOf(elsewhere)).toBe('active');
    const members = await AssignedPerson.findAll({
      where: { projectPartnerId: projectPartner.id },
      order: [['id', 'ASC']],
    });
    expect(members.map(({ status }) => status)).toEqual(['active', 'inactive']);
  });

  test('activates again', async () => {
    const { token, project, partner, projectPartner } = await setUp();
    await setStatus(token, project, partner, 'inactive');
    const res = await setStatus(token, project, partner, 'active');
    expect(res.body.data.status).toBe('active');
    expect(await statusOf(projectPartner)).toBe('active');
  });

  test('the current status again is a 200 without change', async () => {
    const { token, project, partner, projectPartner } = await setUp();
    const before = (await ProjectPartner.findByPk(projectPartner.id)).updatedAt.getTime();
    await new Promise((resolve) => {
      setTimeout(resolve, 1100); // DATETIME has whole seconds
    });
    const res = await setStatus(token, project, partner, 'active');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('active');
    expect((await ProjectPartner.findByPk(projectPartner.id)).updatedAt.getTime()).toBe(before);
  });

  test.each([
    [{ status: 'archived' }, { status: [pm.status.invalid] }],
    [{}, { status: [pm.status.invalid] }],
    [
      { status: 'inactive', partnerRole: 'architect' },
      { partnerRole: [commonMessages.unknownField] },
    ],
  ])('validation: %j', async (body, fields) => {
    const { token, project, partner, projectPartner } = await setUp();
    const res = await api.call(token).patch(url(project, partner)).send(body);
    expect(res.status).toBe(422);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', fields));
    expect(await statusOf(projectPartner)).toBe('active');
  });
});

describe('permissions and organization scoping', () => {
  test('Administrator and Project Manager may change it; a Member gets 403 and nothing changes', async () => {
    const { project, partner, organization, projectPartner } = await setUp();
    for (const role of ['Administrator', 'Project Manager']) {
      const token = await api.tokenWithRole(organization, role);
      expect((await setStatus(token, project, partner, 'active')).status).toBe(200);
    }
    const member = await api.tokenWithRole(organization, 'Member');
    expect((await setStatus(member, project, partner, 'inactive')).body).toEqual(
      errorBody('FORBIDDEN'),
    );
    expect(await statusOf(projectPartner)).toBe('active');
  });

  test('a partner not on this project, or of another organization, is a 404 and nothing changes', async () => {
    const { token, organization, owner, partner } = await setUp();
    const third = await createProject(undefined, organization, owner, { codeNumber: 3 });
    const notOnProject = await setStatus(token, third, partner, 'inactive');
    expect(notOnProject.status).toBe(404);
    expect(notOnProject.body).toEqual(errorBody('NOT_FOUND'));
    const stranger = await setUp();
    expect((await setStatus(token, stranger.project, stranger.partner, 'inactive')).body).toEqual(
      notOnProject.body,
    );
    expect((await setStatus(token, third, 4294967295, 'inactive')).body).toEqual(notOnProject.body);
    expect(await statusOf(stranger.projectPartner)).toBe('active');
  });

  test('wrong ids get the shared message; no login is a 401', async () => {
    const { token, project, partner } = await setUp();
    expect((await setStatus(token, project, 'x', 'inactive')).body).toEqual(
      errorBody('VALIDATION_ERROR', { partnerId: [commonMessages.id.invalid] }),
    );
    expect((await setStatus('nope', project, partner, 'inactive')).status).toBe(401);
  });
});
