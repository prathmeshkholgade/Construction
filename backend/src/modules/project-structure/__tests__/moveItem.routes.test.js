import { projectStructureMessages as m } from '@construction/shared';
import { sequelize, StructureItem } from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';

const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const move = (token, projectId, itemId, position) =>
  api(token).patch(projectId, `/items/${itemId}/position`).send({ position });
const codesOf = async (token, projectId, parentId) =>
  (await api(token).get(projectId)).body.data.items
    .filter((item) => item.parentId === parentId)
    .map(({ code }) => code);

/** Towers A, B, C, D at level 1; Floors 1, 2, 3 under A. */
async function addTree(project) {
  const structure = await addStructure(project);
  const towers = [];
  for (const code of ['A', 'B', 'C', 'D']) towers.push(await addItem(structure, null, { code }));
  const floors = [];
  for (const code of ['F1', 'F2', 'F3']) {
    floors.push(await addItem(structure, towers[0], { itemType: 'Floor', code }));
  }
  return { structure, towers, floors };
}

describe('PATCH /api/projects/:projectId/structure/items/:itemId/position', () => {
  test('drag to another place: the siblings are renumbered in the new order', async () => {
    const { project, token } = await addProject();
    const { towers } = await addTree(project);
    const [a, b, c, d] = towers;
    const res = await move(token, project.id, d.id, 2);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ parentId: null, itemIds: [a.id, d.id, b.id, c.id] });
    expect(await codesOf(token, project.id, null)).toEqual(['A', 'D', 'B', 'C']);
    const positions = await StructureItem.findAll({
      where: { id: [a.id, b.id, c.id, d.id] },
      order: [['position', 'ASC']],
    });
    expect(positions.map(({ code, position }) => [code, position])).toEqual([
      ['A', 1],
      ['D', 2],
      ['B', 3],
      ['C', 4],
    ]);
  });

  test('Move up and Move down among level 2 siblings; WBS IDs do not change', async () => {
    const { project, token } = await addProject();
    const { towers, floors } = await addTree(project);
    const [f1, f2, f3] = floors;
    const before = (await api(token).get(project.id)).body.data.items;

    await move(token, project.id, f3.id, 2); // Move up
    expect(await codesOf(token, project.id, towers[0].id)).toEqual(['F1', 'F3', 'F2']);
    await move(token, project.id, f1.id, 2); // Move down
    expect(await codesOf(token, project.id, towers[0].id)).toEqual(['F3', 'F1', 'F2']);

    const after = (await api(token).get(project.id)).body.data.items;
    const wbs = (items) => Object.fromEntries(items.map(({ id, wbsId }) => [id, wbsId]));
    expect(wbs(after)).toEqual(wbs(before));
    expect(wbs(after)[f2.id]).toBe('WBS-PRJ-001.01.02');
  });

  test('the place it already has changes nothing', async () => {
    const { project, token } = await addProject();
    const { towers } = await addTree(project);
    const [a, b] = towers;
    const res = await move(token, project.id, b.id, 2);
    expect(res.status).toBe(200);
    expect(res.body.data.itemIds.slice(0, 2)).toEqual([a.id, b.id]);
  });

  test('gaps after a delete are closed by the next move', async () => {
    const { project, token } = await addProject();
    const { towers } = await addTree(project);
    const [a, b, c, d] = towers;
    await api(token).delete(project.id, `/items/${b.id}`);
    const res = await move(token, project.id, a.id, 3);
    expect(res.body.data.itemIds).toEqual([c.id, d.id, a.id]);
    const rows = await StructureItem.findAll({ where: { id: [a.id, c.id, d.id] } });
    expect(rows.map(({ position }) => position).sort()).toEqual([1, 2, 3]);
  });

  test('a position past the last sibling is refused on position', async () => {
    const { project, token } = await addProject();
    const { floors } = await addTree(project);
    const res = await move(token, project.id, floors[0].id, 4);
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual({ position: [m.positionOutOfRange] });
  });

  test('a position that is not a whole number of 1 or more is refused', async () => {
    const { project, token } = await addProject();
    const { towers } = await addTree(project);
    for (const position of [0, 'up', undefined]) {
      const res = await move(token, project.id, towers[0].id, position);
      expect(res.body.error.fields).toEqual({ position: [m.position.invalid] });
    }
  });

  test('not found, 403 for a Member, 404 for another organization', async () => {
    const { project, token, organization } = await addProject();
    const { towers } = await addTree(project);
    expect((await move(token, project.id, 999999999, 1)).status).toBe(404);
    const member = await addMember(organization, 'Member');
    expect((await move(member.token, project.id, towers[0].id, 2)).status).toBe(403);
    const stranger = await addProject();
    expect((await move(stranger.token, project.id, towers[0].id, 2)).status).toBe(404);
  });
});
