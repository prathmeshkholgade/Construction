import { APP_TIME_ZONE, commonMessages, milestoneMessages as mm } from '@construction/shared';
import { Milestone, Project, sequelize } from '../../../models/index.js';
import { createMilestone, createProject } from '../../../test/factories.js';
import { createProjectApi, errorBody } from '../../../test/projectApi.js';

const api = createProjectApi();
// Today in the app's time zone, computed here so the test does not reuse the code it checks.
const todayIn = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE }).format(new Date());
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

const FORM = {
  name: 'Foundation Completion',
  description: 'All pile caps cast',
  plannedDate: '2027-03-01',
  status: 'upcoming',
  criticalPathGate: true,
};

async function setUp() {
  const context = await api.addOrganization();
  const project = await createProject(undefined, context.organization, context.owner);
  return { ...context, project };
}
const url = (project, milestoneId) =>
  `/api/projects/${project.id ?? project}/milestones${milestoneId ? `/${milestoneId}` : ''}`;
const add = (token, project, body = FORM) => api.call(token).post(url(project)).send(body);

describe('POST /api/projects/:projectId/milestones', () => {
  test('adds a milestone with the first gate code and returns it', async () => {
    const { token, project } = await setUp();
    const res = await add(token, project);
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      gateCode: 'GATE-01',
      name: 'Foundation Completion',
      description: 'All pile caps cast',
      plannedDate: '2027-03-01',
      status: 'upcoming',
      actualDate: null,
      criticalPathGate: true,
    });
  });

  test('ten at the same moment get ten gate codes without a gap; another project starts at GATE-01', async () => {
    const { token, project, organization, owner } = await setUp();
    const results = await Promise.all(Array.from({ length: 10 }, () => add(token, project)));
    expect(results.map(({ status }) => status)).toEqual(Array(10).fill(201));
    expect(results.map(({ body }) => body.data.gateCode).sort()).toEqual(
      Array.from({ length: 10 }, (_, i) => `GATE-${String(i + 1).padStart(2, '0')}`),
    );
    expect((await Project.findByPk(project.id)).lastGateNumber).toBe(10);
    const second = await createProject(undefined, organization, owner, { codeNumber: 2 });
    expect((await add(token, second)).body.data.gateCode).toBe('GATE-01');
  });

  test('a deleted gate code is never given again', async () => {
    const { token, project } = await setUp();
    await add(token, project);
    const second = await add(token, project);
    await api.call(token).delete(url(project, second.body.data.id));
    expect((await add(token, project)).body.data.gateCode).toBe('GATE-03');
  });

  test('adding a milestone does not change the project updated_at', async () => {
    const { token, project } = await setUp();
    const before = (await Project.findByPk(project.id)).updatedAt.getTime();
    await new Promise((resolve) => {
      setTimeout(resolve, 1100); // DATETIME has whole seconds
    });
    await add(token, project);
    expect((await Project.findByPk(project.id)).updatedAt.getTime()).toBe(before);
  });

  test('a failed insert rolls back the counter, so the next milestone still gets GATE-01', async () => {
    const { token, project } = await setUp();
    const spy = jest.spyOn(Milestone, 'create').mockRejectedValueOnce(new Error('disk full'));
    const res = await add(token, project);
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect((await Project.findByPk(project.id)).lastGateNumber).toBe(0);
    expect((await add(token, project)).body.data.gateCode).toBe('GATE-01');
  });

  test('a completed milestone needs its actual date, up to today in India time', async () => {
    const { token, project } = await setUp();
    const completed = { ...FORM, status: 'completed' };
    const today = todayIn();
    const res = await add(token, project, { ...completed, actualDate: today });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'completed', actualDate: today });
  });

  describe('validation: the same shared messages as the form', () => {
    const tomorrow = () => {
      const date = new Date(`${todayIn()}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + 1);
      return date.toISOString().slice(0, 10);
    };
    test.each([
      ['name', { name: ' ' }, mm.name.required],
      ['name', { name: 'a'.repeat(151) }, mm.name.max],
      ['description', { description: 'a'.repeat(501) }, mm.description.max],
      ['plannedDate', { plannedDate: '2027-02-30' }, mm.plannedDate.invalid],
      ['status', { status: 'cancelled' }, mm.status.invalid],
      ['actualDate', { status: 'completed' }, mm.actualDate.required],
      ['actualDate', { status: 'completed', actualDate: 'soon' }, mm.actualDate.invalid],
      ['actualDate', { status: 'delayed', actualDate: '2026-12-01' }, mm.actualDate.notAllowed],
      ['criticalPathGate', { criticalPathGate: 'yes' }, mm.criticalPathGate.invalid],
    ])('%s: %j', async (field, changes, message) => {
      const { token, project } = await setUp();
      const res = await add(token, project, { ...FORM, ...changes });
      expect(res.status).toBe(422);
      expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
    });

    test('an actual date after today', async () => {
      const { token, project } = await setUp();
      const res = await add(token, project, {
        ...FORM,
        status: 'completed',
        actualDate: tomorrow(),
      });
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { actualDate: [mm.actualDate.future] }),
      );
    });

    test('the gate code cannot be sent', async () => {
      const { token, project } = await setUp();
      const res = await add(token, project, { ...FORM, gateNumber: 7 });
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { gateNumber: [commonMessages.unknownField] }),
      );
    });
  });
});

describe('GET /api/projects/:projectId/milestones', () => {
  test('lists by planned date, then gate code, for every role', async () => {
    const { token, project, organization } = await setUp();
    await createMilestone(undefined, project, { gateNumber: 1, plannedDate: '2027-05-01' });
    await createMilestone(undefined, project, { gateNumber: 3, plannedDate: '2027-01-01' });
    await createMilestone(undefined, project, { gateNumber: 2, plannedDate: '2027-01-01' });
    const res = await api.call(token).get(url(project));
    expect(res.status).toBe(200);
    expect(res.body.data.map(({ gateCode }) => gateCode)).toEqual([
      'GATE-02',
      'GATE-03',
      'GATE-01',
    ]);
    expect(res.body.meta).toEqual({ total: 3 });
    const member = await api.tokenWithRole(organization, 'Member');
    expect((await api.call(member).get(url(project))).status).toBe(200);
  });

  test('a project without milestones gives an empty list', async () => {
    const { token, project } = await setUp();
    const res = await api.call(token).get(url(project));
    expect(res.body).toEqual({ success: true, data: [], meta: { total: 0 } });
  });
});

describe('PUT and DELETE /api/projects/:projectId/milestones/:milestoneId', () => {
  test('edits every field but never the gate code', async () => {
    const { token, project } = await setUp();
    const { body } = await add(token, project);
    const res = await api.call(token).put(url(project, body.data.id)).send({
      name: 'Superstructure Topped Out',
      plannedDate: '2027-09-01',
      status: 'completed',
      actualDate: '2026-11-30',
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      id: body.data.id,
      gateCode: 'GATE-01',
      name: 'Superstructure Topped Out',
      description: null,
      plannedDate: '2027-09-01',
      status: 'completed',
      actualDate: '2026-11-30',
      criticalPathGate: false,
    });
  });

  test('changing the status away from Completed clears the actual date', async () => {
    const { token, project } = await setUp();
    const { body } = await add(token, project, {
      ...FORM,
      status: 'completed',
      actualDate: '2026-11-30',
    });
    const res = await api.call(token).put(url(project, body.data.id)).send(FORM);
    expect(res.body.data.actualDate).toBeNull();
  });

  test('deletes a milestone', async () => {
    const { token, project } = await setUp();
    const { body } = await add(token, project);
    const res = await api.call(token).delete(url(project, body.data.id));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: null });
    expect(await Milestone.findByPk(body.data.id)).toBeNull();
  });

  test('a milestone of another project, or of another organization, is a 404', async () => {
    const { token, project, organization, owner } = await setUp();
    const otherProject = await createProject(undefined, organization, owner, { codeNumber: 2 });
    const { body } = await add(token, otherProject);
    // Right milestone, wrong project in the URL.
    expect((await api.call(token).put(url(project, body.data.id)).send(FORM)).status).toBe(404);
    expect((await api.call(token).delete(url(project, body.data.id))).status).toBe(404);

    const stranger = await setUp();
    const foreign = await api.call(stranger.token).put(url(otherProject, body.data.id)).send(FORM);
    expect(foreign.status).toBe(404);
    expect(foreign.body).toEqual(errorBody('NOT_FOUND'));
    expect(await Milestone.findByPk(body.data.id)).not.toBeNull();
  });

  test.each([
    ['name', { name: '' }, mm.name.required],
    ['plannedDate', { plannedDate: '2027-13-01' }, mm.plannedDate.invalid],
    ['status', { status: undefined }, mm.status.invalid],
    ['actualDate', { status: 'completed' }, mm.actualDate.required],
    ['actualDate', { actualDate: '2026-12-01' }, mm.actualDate.notAllowed],
    ['gateNumber', { gateNumber: 9 }, commonMessages.unknownField],
  ])('edit validation %s: %j', async (field, changes, message) => {
    const { token, project } = await setUp();
    const { body } = await add(token, project);
    const res = await api
      .call(token)
      .put(url(project, body.data.id))
      .send({ ...FORM, ...changes });
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
    expect((await Milestone.findByPk(body.data.id)).name).toBe(FORM.name);
  });

  test('wrong ids get the shared message', async () => {
    const { token, project } = await setUp();
    const res = await api.call(token).delete(url(project, 'abc'));
    expect(res.body).toEqual(
      errorBody('VALIDATION_ERROR', { milestoneId: [commonMessages.id.invalid] }),
    );
  });
});

describe('permissions and organization scoping', () => {
  test('Administrator and Project Manager may manage; a Member gets 403 and nothing changes', async () => {
    const { project, organization, token } = await setUp();
    for (const role of ['Administrator', 'Project Manager']) {
      expect((await add(await api.tokenWithRole(organization, role), project)).status).toBe(201);
    }
    const member = await api.tokenWithRole(organization, 'Member');
    const { body } = await add(token, project);
    expect((await add(member, project)).body).toEqual(errorBody('FORBIDDEN'));
    expect((await api.call(member).put(url(project, body.data.id)).send(FORM)).status).toBe(403);
    expect((await api.call(member).delete(url(project, body.data.id))).status).toBe(403);
    expect(await Milestone.count({ where: { projectId: project.id } })).toBe(3);
  });

  test('a project of another organization and one that does not exist give the same 404', async () => {
    const other = await setUp();
    const { token } = await setUp();
    const notOurs = await add(token, other.project);
    expect(notOurs.status).toBe(404);
    expect(notOurs.body).toEqual(errorBody('NOT_FOUND'));
    expect((await api.call(token).get(url(other.project))).status).toBe(404);
    expect((await add(token, 4294967295)).body).toEqual(notOurs.body);
    expect(await Milestone.count({ where: { projectId: other.project.id } })).toBe(0);
  });

  test('needs a login', async () => {
    const { project } = await setUp();
    expect((await api.call('nope').get(url(project))).status).toBe(401);
  });
});
