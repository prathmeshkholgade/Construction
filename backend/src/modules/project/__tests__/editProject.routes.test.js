import { commonMessages, projectMessages as pm } from '@construction/shared';
import { Project, sequelize } from '../../../models/index.js';
import { createProject } from '../../../test/factories.js';
import { createProjectApi, errorBody } from '../../../test/projectApi.js';

const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

const FORM = {
  name: ' ABC Residential Tower ',
  type: 'commercial',
  location: 'Bhopal',
  value: '250000000.50',
  startDate: '2026-12-10',
  expectedCompletionDate: '2028-06-30',
  description: 'Two towers',
  clientName: 'ABC Enterprise',
  projectManagerName: 'Rahul Sharma',
  executionStage: 'substructure_works',
  status: 'in_progress',
};

async function setUp(projectChanges) {
  const context = await api.addOrganization();
  const project = await createProject(undefined, context.organization, context.owner, {
    codeNumber: 3,
    ...projectChanges,
  });
  return { ...context, project };
}
const edit = (token, id, body = FORM) => api.call(token).put(`/api/projects/${id}`).send(body);

describe('GET /api/projects/:id (new fields)', () => {
  test('a new project is in the Planning stage, without client or project manager', async () => {
    const { token, project } = await setUp();
    const res = await api.call(token).get(`/api/projects/${project.id}`);
    expect(res.body.data).toMatchObject({
      clientName: null,
      projectManagerName: null,
      executionStage: 'planning',
    });
    expect(res.body.data).not.toHaveProperty('lastGateNumber');
  });
});

describe('PUT /api/projects/:id', () => {
  test('saves every editable field and returns the Project', async () => {
    const { token, project } = await setUp();
    const res = await edit(token, project.id);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      id: project.id,
      code: 'PRJ-003',
      name: 'ABC Residential Tower',
      type: 'commercial',
      location: 'Bhopal',
      value: '250000000.50',
      currency: 'INR',
      startDate: '2026-12-10',
      expectedCompletionDate: '2028-06-30',
      description: 'Two towers',
      status: 'in_progress',
      progressPercent: 0,
      clientName: 'ABC Enterprise',
      projectManagerName: 'Rahul Sharma',
      executionStage: 'substructure_works',
      createdAt: expect.any(String),
    });
    expect((await api.call(token).get(`/api/projects/${project.id}`)).body.data).toEqual(
      res.body.data,
    );
  });

  test('empty optional fields are stored as null', async () => {
    const { token, project } = await setUp({ clientName: 'Old', description: 'Old' });
    const res = await edit(token, project.id, {
      ...FORM,
      description: '',
      clientName: '  ',
      projectManagerName: undefined,
    });
    expect(res.body.data).toMatchObject({
      description: null,
      clientName: null,
      projectManagerName: null,
    });
  });

  test('completed and cancelled projects can still be edited', async () => {
    for (const status of ['completed', 'cancelled']) {
      const { token, project } = await setUp({ status });
      const res = await edit(token, project.id, { ...FORM, status });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(status);
    }
  });

  test('the gate counter, progress, code and creator are never written', async () => {
    const { token, project, owner } = await setUp({ lastGateNumber: 4, progressPercent: 30 });
    await edit(token, project.id);
    const stored = await Project.findByPk(project.id);
    expect(stored).toMatchObject({
      lastGateNumber: 4,
      progressPercent: 30,
      codeNumber: 3,
      createdByUserId: owner.id,
      currency: 'INR',
    });
  });

  test.each(['code', 'currency', 'progressPercent', 'lastGateNumber', 'organizationId'])(
    '%s cannot be sent',
    async (field) => {
      const { token, project } = await setUp();
      const res = await edit(token, project.id, { ...FORM, [field]: 1 });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { [field]: [commonMessages.unknownField] }),
      );
    },
  );

  describe('validation: the same shared messages as the form', () => {
    test.each([
      ['name', '  ', pm.name.required],
      ['type', 'castle', pm.type.invalid],
      ['value', 0, pm.value.positive],
      ['expectedCompletionDate', '2026-12-09', pm.expectedCompletionDate.beforeStart],
      ['clientName', 'a'.repeat(151), pm.clientName.max],
      ['projectManagerName', 'a'.repeat(101), pm.projectManagerName.max],
      ['clientName', 5, pm.clientName.invalid],
      ['projectManagerName', 5, pm.projectManagerName.invalid],
      ['executionStage', 'demolition', pm.executionStage.invalid],
      ['status', undefined, pm.status.invalid],
    ])('%s = %j', async (field, value, message) => {
      const { token, project } = await setUp();
      const res = await edit(token, project.id, { ...FORM, [field]: value });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
    });

    test('a wrong ID gets the shared message', async () => {
      const { token } = await setUp();
      const res = await edit(token, 'abc');
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { id: [commonMessages.id.invalid] }));
    });
  });

  test('Administrator and Project Manager may edit; a Member gets 403 and nothing changes', async () => {
    const { organization, project } = await setUp();
    for (const role of ['Administrator', 'Project Manager']) {
      const res = await edit(await api.tokenWithRole(organization, role), project.id);
      expect(res.status).toBe(200);
    }
    await project.update({ name: 'Before' });
    const member = await api.tokenWithRole(organization, 'Member');
    const res = await edit(member, project.id);
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody('FORBIDDEN'));
    expect((await Project.findByPk(project.id)).name).toBe('Before');
  });

  test('a project of another organization and one that does not exist give the same 404', async () => {
    const other = await setUp();
    const { token } = await setUp();
    const notOurs = await edit(token, other.project.id);
    expect(notOurs.status).toBe(404);
    expect(notOurs.body).toEqual(errorBody('NOT_FOUND'));
    expect((await edit(token, 4294967295)).body).toEqual(notOurs.body);
    expect((await Project.findByPk(other.project.id)).name).not.toBe('ABC Residential Tower');
  });

  test('needs a login', async () => {
    const { project } = await setUp();
    expect((await api.call('nope').put(`/api/projects/${project.id}`).send(FORM)).status).toBe(401);
  });
});
