import { PROJECT_STRUCTURE_LIMITS, projectStructureMessages as m } from '@construction/shared';
import { ProjectStructure, sequelize, StructureItem } from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';

const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const conflictBody = (message) => ({ success: false, error: { code: 'CONFLICT', message } });
const level = (itemType, prefix, quantity, changes) => ({
  itemType,
  quantity,
  prefix,
  numberFormat: 'two_digit',
  startAt: 1,
  ...changes,
});
const towers = (quantity = 4, changes) => level('Tower', 'T', quantity, changes);
const floors = (quantity = 3, changes) => level('Floor', 'FL', quantity, changes);
const units = (quantity = 5, changes) => level('Unit', 'U', quantity, changes);
const generate = (token, projectId, levels, parentId = null) =>
  api(token).post(projectId, '/generate').send({ parentId, levels });
const countItems = (projectId) =>
  StructureItem.count({
    include: [{ association: 'structure', where: { projectId }, attributes: [] }],
  });

describe('POST /api/projects/:projectId/structure/generate', () => {
  test('4, 3 and 5 from the root create 76 items with names, codes, numbers and order', async () => {
    const { project, token } = await addProject();
    const res = await generate(token, project.id, [towers(), floors(), units()]);
    expect(res.status).toBe(201);
    const { items, itemCount, levelCount, status } = res.body.data;
    expect([itemCount, levelCount, status]).toEqual([76, 3, 'draft']);
    expect(items.filter((i) => i.level === 1).map((i) => i.code)).toEqual([
      'T-01',
      'T-02',
      'T-03',
      'T-04',
    ]);

    // Tree order: T-01, its first floor, that floor's five units, the next floor, …
    expect(items.slice(0, 8).map(({ name, code, wbsId }) => [name, code, wbsId])).toEqual([
      ['Tower 01', 'T-01', 'WBS-PRJ-001.01'],
      ['Floor 01', 'FL-01', 'WBS-PRJ-001.01.01'],
      ['Unit 01', 'U-01', 'WBS-PRJ-001.01.01.01'],
      ['Unit 02', 'U-02', 'WBS-PRJ-001.01.01.02'],
      ['Unit 03', 'U-03', 'WBS-PRJ-001.01.01.03'],
      ['Unit 04', 'U-04', 'WBS-PRJ-001.01.01.04'],
      ['Unit 05', 'U-05', 'WBS-PRJ-001.01.01.05'],
      ['Floor 02', 'FL-02', 'WBS-PRJ-001.01.02'],
    ]);
    // Every child's parent is the item just above its level in tree order.
    const byId = new Map(items.map((i) => [i.id, i]));
    for (const item of items.filter((i) => i.parentId)) {
      expect(byId.get(item.parentId).level).toBe(item.level - 1);
    }
    expect(items.at(-1)).toMatchObject({ wbsId: 'WBS-PRJ-001.04.03.05', itemType: 'Unit' });

    // Counters: the structure has 4, each tower 3, each floor 5, each unit 0.
    const structure = await ProjectStructure.findOne({ where: { projectId: project.id } });
    expect(structure.lastChildNumber).toBe(4);
    const stored = await StructureItem.findAll({ where: { projectStructureId: structure.id } });
    const counters = Object.fromEntries([1, 2, 3].map((l) => [l, new Set()]));
    for (const row of stored) counters[row.level].add(row.lastChildNumber);
    expect(counters).toEqual({ 1: new Set([3]), 2: new Set([5]), 3: new Set([0]) });
  });

  test('the response matches what GET returns afterwards', async () => {
    const { project, token } = await addProject();
    const res = await generate(token, project.id, [towers(2), floors(2)]);
    expect((await api(token).get(project.id)).body.data).toEqual(res.body.data);
  });

  test('letters start at the starting letter and go on after Z', async () => {
    const { project, token } = await addProject();
    const res = await generate(token, project.id, [
      towers(3, { numberFormat: 'letters', startAt: 'y' }),
    ]);
    expect(res.body.data.items.map(({ name, code }) => [name, code])).toEqual([
      ['Tower Y', 'T-Y'],
      ['Tower Z', 'T-Z'],
      ['Tower AA', 'T-AA'],
    ]);
  });

  test('under an item: only the levels below it, after its existing children', async () => {
    const { project, token } = await addProject();
    const structure = await addStructure(project);
    const tower = await addItem(structure, null);
    const existing = await addItem(structure, tower, { itemType: 'Floor', code: 'G', position: 1 });
    await tower.update({ lastChildNumber: 7 });

    const res = await generate(token, project.id, [floors(2, { startAt: 3 }), units(2)], tower.id);
    expect(res.status).toBe(201);
    const children = res.body.data.items.filter((i) => i.parentId === tower.id);
    expect(
      children.map(({ id, code, sequenceNumber }) => [id === existing.id, code, sequenceNumber]),
    ).toEqual([
      [true, 'G', 1],
      [false, 'FL-03', 8],
      [false, 'FL-04', 9],
    ]);
    expect(res.body.data.itemCount).toBe(2 + 2 + 4);
    await tower.reload();
    expect(tower.lastChildNumber).toBe(9);
  });

  test('Generate again on the root continues the numbers and adds after the existing items', async () => {
    const { project, token } = await addProject();
    await generate(token, project.id, [towers(2)]);
    const res = await generate(token, project.id, [towers(2, { prefix: 'B' })]);
    expect(res.body.data.items.map(({ code, sequenceNumber }) => [code, sequenceNumber])).toEqual([
      ['T-01', 1],
      ['T-02', 2],
      ['B-01', 3],
      ['B-02', 4],
    ]);
  });

  describe('refused, and nothing is created', () => {
    test('levels that go below level 3', async () => {
      const { project, token } = await addProject();
      const structure = await addStructure(project);
      const tower = await addItem(structure, null);
      const floor = await addItem(structure, tower);
      for (const [levels, parentId] of [
        [[floors(), units()], floor.id],
        [[units()], (await addItem(structure, floor)).id],
      ]) {
        const res = await generate(token, project.id, levels, parentId);
        expect(res.status).toBe(409);
        expect(res.body).toEqual(conflictBody(m.tooDeep));
      }
      expect(await countItems(project.id)).toBe(3);
    });

    test('more than 2,000 items in the project', async () => {
      const { project, token } = await addProject();
      const max = PROJECT_STRUCTURE_LIMITS.maxItemsPerProject;
      const structure = await addStructure(project, { lastChildNumber: max - 10 });
      await StructureItem.bulkCreate(
        Array.from({ length: max - 10 }, (_, i) => ({
          projectStructureId: structure.id,
          level: 1,
          sequenceNumber: i + 1,
          position: i + 1,
          itemType: 'Tower',
          name: `X ${i}`,
          code: `X-${i}`,
        })),
      );
      const res = await generate(token, project.id, [towers(11)]);
      expect(res.body).toEqual(conflictBody(m.tooManyItems));
      expect((await generate(token, project.id, [towers(10)])).status).toBe(201);
      expect(await countItems(project.id)).toBe(max);
    });

    test('new codes that siblings already use, named in the message', async () => {
      const { project, token } = await addProject();
      const structure = await addStructure(project);
      await addItem(structure, null, { code: 't-02' });
      await addItem(structure, null, { code: 'Ť-03' });
      const res = await generate(token, project.id, [towers(), floors()]);
      expect(res.status).toBe(409);
      expect(res.body).toEqual(conflictBody(m.codesTaken(['T-02', 'T-03'])));
      expect(await countItems(project.id)).toBe(2);
    });

    test('more than 500 items, checked before the service', async () => {
      const { project, token } = await addProject();
      const res = await generate(token, project.id, [towers(5), floors(10), units(10)]);
      expect(res.status).toBe(422);
      expect(res.body.error.fields).toEqual({ levels: [m.levels.tooManyItems] });
    });

    test('an unknown parent or one of another project', async () => {
      const { project, token } = await addProject();
      const other = await addProject();
      const otherTower = (await generate(other.token, other.project.id, [towers(1)])).body.data
        .items[0];
      for (const parentId of [otherTower.id, 999999999]) {
        expect((await generate(token, project.id, [floors()], parentId)).status).toBe(404);
      }
      expect(await ProjectStructure.count({ where: { projectId: project.id } })).toBe(0);
    });
  });

  test('two Generates and an Add at once wait for each other: numbers 1 to 7, no gap or repeat', async () => {
    const { project, token } = await addProject();
    await addStructure(project);
    const results = await Promise.all([
      generate(token, project.id, [towers(3, { prefix: 'A' })]),
      generate(token, project.id, [towers(3, { prefix: 'B' })]),
      api(token).post(project.id, '/items').send({ itemType: 'Tower', name: 'Club', code: 'C' }),
    ]);
    expect(results.map(({ status }) => status)).toEqual([201, 201, 201]);
    const { items } = (await api(token).get(project.id)).body.data;
    expect(items.map(({ sequenceNumber }) => sequenceNumber).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
    // Each Generate's towers stay together and in number order.
    for (const prefix of ['A', 'B']) {
      const numbers = items
        .filter((i) => i.code.startsWith(`${prefix}-`))
        .map((i) => i.sequenceNumber);
      expect(numbers[1] - numbers[0]).toBe(1);
      expect(numbers[2] - numbers[1]).toBe(1);
    }
  });

  test('a Member gets 403; another organization gets 404', async () => {
    const { project, organization } = await addProject();
    const member = await addMember(organization, 'Member');
    expect((await generate(member.token, project.id, [towers()])).status).toBe(403);
    const stranger = await addProject();
    expect((await generate(stranger.token, project.id, [towers()])).status).toBe(404);
  });

  test('a large Generate finds every new parent again by its number', async () => {
    const { project, token } = await addProject();
    // 4 + 4·5 + 4·5·23 = 484 items: three multi-row inserts read back by parent and number.
    const res = await generate(token, project.id, [towers(4), floors(5), units(23)]);
    expect(res.status).toBe(201);
    const { items } = res.body.data;
    expect(items).toHaveLength(484);
    const childrenOf = (id) => items.filter((i) => i.parentId === id).length;
    for (const item of items) {
      expect(childrenOf(item.id)).toBe([5, 23, 0][item.level - 1]);
    }
  });
});
