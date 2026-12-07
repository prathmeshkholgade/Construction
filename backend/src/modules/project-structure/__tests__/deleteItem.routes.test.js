import { commonMessages } from '@construction/shared';
import { sequelize, StructureItem, StructureItemSpecification } from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';

const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, addSpecifications, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const remove = (token, projectId, itemId) => api(token).delete(projectId, `/items/${itemId}`);

/** Tower A > Floor 01 (Unit 101, Unit 102, Shop 1), Floor 02 (Unit 201); Tower B. */
async function addTree(project) {
  const structure = await addStructure(project, { lastChildNumber: 2 });
  const towerA = await addItem(structure, null, { code: 'T-A', lastChildNumber: 2 });
  const towerB = await addItem(structure, null, { code: 'T-B' });
  const floor1 = await addItem(structure, towerA, { itemType: 'Floor', code: 'FL-01' });
  const floor2 = await addItem(structure, towerA, { itemType: 'Floor', code: 'FL-02' });
  const unit101 = await addItem(structure, floor1, { itemType: 'Unit', code: 'U-101' });
  await addItem(structure, floor1, { itemType: 'Unit', code: 'U-102' });
  await addItem(structure, floor1, { itemType: 'Shop', code: 'S-1' });
  await addItem(structure, floor2, { itemType: 'Unit', code: 'U-201' });
  await addSpecifications(unit101, [['Type', '2BHK']]);
  await addSpecifications(towerA, [['Area', '10,000 sq.ft.']]);
  return { structure, towerA, towerB, floor1, floor2, unit101 };
}

describe('DELETE /api/projects/:projectId/structure/items/:itemId', () => {
  test('removes a 3-level branch with its specifications and counts it per level and type', async () => {
    const { project, token } = await addProject();
    const { structure, towerA, towerB, unit101 } = await addTree(project);

    const res = await remove(token, project.id, towerA.id);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 7,
      byLevel: [
        { level: 1, itemType: 'Tower', count: 1 },
        { level: 2, itemType: 'Floor', count: 2 },
        { level: 3, itemType: 'Shop', count: 1 },
        { level: 3, itemType: 'Unit', count: 3 },
      ],
    });
    const left = await StructureItem.findAll({ where: { projectStructureId: structure.id } });
    expect(left.map(({ id }) => id)).toEqual([towerB.id]);
    expect(
      await StructureItemSpecification.count({
        where: { structureItemId: [towerA.id, unit101.id] },
      }),
    ).toBe(0);
  });

  test('removing a leaf leaves its siblings in their order', async () => {
    const { project, token } = await addProject();
    const { floor1, floor2 } = await addTree(project);
    const res = await remove(token, project.id, floor1.id);
    expect(res.body.data).toEqual({
      total: 4,
      byLevel: [
        { level: 2, itemType: 'Floor', count: 1 },
        { level: 3, itemType: 'Shop', count: 1 },
        { level: 3, itemType: 'Unit', count: 2 },
      ],
    });
    const { items } = (await api(token).get(project.id)).body.data;
    expect(items.map(({ code }) => code)).toEqual(['T-A', 'FL-02', 'U-201', 'T-B']);
    expect(items.find(({ id }) => id === floor2.id).wbsId).toBe('WBS-PRJ-001.01.02');
  });

  test('a deleted number is not given again: the next item gets a new one', async () => {
    const { project, token } = await addProject();
    const { towerB } = await addTree(project);
    await remove(token, project.id, towerB.id);
    const res = await api(token)
      .post(project.id, '/items')
      .send({ itemType: 'Tower', name: 'Tower C', code: 'T-C' });
    expect(res.body.data).toMatchObject({ sequenceNumber: 3, wbsId: 'WBS-PRJ-001.03' });
  });

  test('deleting every item keeps the structure and its counter', async () => {
    const { project, token } = await addProject();
    const { towerA, towerB } = await addTree(project);
    await remove(token, project.id, towerA.id);
    await remove(token, project.id, towerB.id);
    const structure = (await api(token).get(project.id)).body.data;
    expect(structure).toMatchObject({ status: 'draft', itemCount: 0, levelCount: 0 });
    const res = await api(token)
      .post(project.id, '/items')
      .send({ itemType: 'Tower', name: 'Tower C', code: 'T-C' });
    expect(res.body.data.sequenceNumber).toBe(3);
  });

  test('an item of another project, an unknown id or a project without a structure is not found', async () => {
    const { project, token } = await addProject();
    const other = await addProject();
    const { towerA } = await addTree(other.project);
    expect((await remove(token, project.id, towerA.id)).status).toBe(404);
    expect((await remove(other.token, other.project.id, 999999999)).status).toBe(404);
    expect(await StructureItem.count({ where: { id: towerA.id } })).toBe(1);
  });

  test('an item id that is not a number is refused', async () => {
    const { project, token } = await addProject();
    const res = await remove(token, project.id, 'x');
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual({ itemId: [commonMessages.id.invalid] });
  });

  test('a Project Manager may delete; a Member gets 403; another organization gets 404', async () => {
    const { project, organization } = await addProject();
    const { towerA, towerB } = await addTree(project);
    const member = await addMember(organization, 'Member');
    const manager = await addMember(organization, 'Project Manager');
    expect((await remove(member.token, project.id, towerA.id)).status).toBe(403);
    expect((await remove(manager.token, project.id, towerA.id)).status).toBe(200);
    const stranger = await addProject();
    expect((await remove(stranger.token, project.id, towerB.id)).status).toBe(404);
  });
});
