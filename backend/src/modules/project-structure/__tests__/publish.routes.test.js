import { projectStructureMessages as m } from '@construction/shared';
import { ProjectStructure, sequelize } from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';

const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const conflictBody = (message) => ({ success: false, error: { code: 'CONFLICT', message } });
const publish = (token, projectId) => api(token).post(projectId, '/publish');

describe('POST /api/projects/:projectId/structure/publish', () => {
  test('publishes the draft, records who and when, and a Member then sees it', async () => {
    const { project, organization } = await addProject();
    const structure = await addStructure(project);
    const tower = await addItem(structure, null);
    await addItem(structure, tower, { itemType: 'Floor', code: 'FL-01' });
    const manager = await addMember(organization, 'Project Manager');
    const member = await addMember(organization, 'Member');
    expect((await api(member.token).get(project.id)).body.data.itemCount).toBe(0);

    const res = await publish(manager.token, project.id);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'published', itemCount: 2, levelCount: 2 });
    expect(new Date(res.body.data.publishedAt).getTime()).toBeGreaterThan(Date.now() - 60_000);
    await structure.reload();
    expect(structure).toMatchObject({ status: 'published', publishedByUserId: manager.user.id });

    expect((await api(member.token).get(project.id)).body.data).toMatchObject({
      status: 'published',
      itemCount: 2,
    });
  });

  test('publishing again changes nothing and answers 200 with the current structure', async () => {
    const { project, token, organization } = await addProject();
    const publishedAt = new Date('2026-12-01T10:00:00Z');
    const publisher = (await addMember(organization, 'Administrator')).user;
    const structure = await addStructure(project, {
      status: 'published',
      publishedAt,
      publishedByUserId: publisher.id,
    });
    await addItem(structure, null);
    const res = await publish(token, project.id);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'published',
      publishedAt: publishedAt.toISOString(),
      itemCount: 1,
    });
    await structure.reload();
    expect(structure.publishedByUserId).toBe(publisher.id);
  });

  test('a published structure can still be changed', async () => {
    const { project, token } = await addProject();
    await api(token).post(project.id, '/items').send({ itemType: 'Tower', name: 'A', code: 'A' });
    await publish(token, project.id);
    const res = await api(token)
      .post(project.id, '/items')
      .send({ itemType: 'Tower', name: 'B', code: 'B' });
    expect(res.status).toBe(201);
    expect((await api(token).get(project.id)).body.data).toMatchObject({
      status: 'published',
      itemCount: 2,
    });
  });

  test('without items, or without a structure, publishing is refused', async () => {
    const { project, token } = await addProject();
    expect((await publish(token, project.id)).body).toEqual(conflictBody(m.publishEmpty));
    expect(await ProjectStructure.count({ where: { projectId: project.id } })).toBe(0);

    await addStructure(project);
    const res = await publish(token, project.id);
    expect(res.status).toBe(409);
    expect(res.body).toEqual(conflictBody(m.publishEmpty));
    expect((await ProjectStructure.findOne({ where: { projectId: project.id } })).status).toBe(
      'draft',
    );
  });

  test('a Member gets 403; another organization gets 404', async () => {
    const { project, organization } = await addProject();
    const structure = await addStructure(project);
    await addItem(structure, null);
    const member = await addMember(organization, 'Member');
    expect((await publish(member.token, project.id)).status).toBe(403);
    const stranger = await addProject();
    expect((await publish(stranger.token, project.id)).status).toBe(404);
    expect((await ProjectStructure.findByPk(structure.id)).status).toBe('draft');
  });
});
