import {
  commonMessages,
  ERROR_CODES,
  PROJECT_STRUCTURE_LIMITS,
  projectStructureMessages as m,
} from '@construction/shared';
import {
  ProjectStructure,
  sequelize,
  StructureItem,
  StructureItemSpecification,
} from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';

const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const conflictBody = (message) => ({ success: false, error: { code: 'CONFLICT', message } });
const fieldBody = (fields) => ({
  success: false,
  error: { code: 'VALIDATION_ERROR', message: ERROR_CODES.VALIDATION_ERROR.message, fields },
});
const item = (changes) => ({ itemType: 'Tower', name: 'Tower A', code: 'T-A', ...changes });
const add = (token, projectId, body) => api(token).post(projectId, '/items').send(body);

describe('POST /api/projects/:projectId/structure/items', () => {
  test('the first item creates a draft structure and is level 1, number 01', async () => {
    const { project, token } = await addProject({ codeNumber: 3 });
    const res = await add(token, project.id, item());
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      parentId: null,
      level: 1,
      sequenceNumber: 1,
      wbsId: 'WBS-PRJ-003.01',
      itemType: 'Tower',
      name: 'Tower A',
      code: 'T-A',
      specifications: [],
    });
    const structure = await ProjectStructure.findOne({ where: { projectId: project.id } });
    expect(structure).toMatchObject({ status: 'draft', lastChildNumber: 1, publishedAt: null });
  });

  test('children get their level, the next number of their parent and go last', async () => {
    const { project, token } = await addProject();
    const tower = (await add(token, project.id, item())).body.data;
    const floor1 = (
      await add(
        token,
        project.id,
        item({ parentId: tower.id, itemType: 'Floor', name: 'Floor 01', code: 'FL-01' }),
      )
    ).body.data;
    const floor2 = (
      await add(
        token,
        project.id,
        item({ parentId: tower.id, itemType: 'Floor', name: 'Floor 02', code: 'FL-02' }),
      )
    ).body.data;
    const unit = (
      await add(
        token,
        project.id,
        item({ parentId: floor2.id, itemType: 'Unit', name: 'Unit 1', code: 'U-1' }),
      )
    ).body.data;

    expect([floor1.level, floor1.wbsId, floor2.wbsId]).toEqual([
      2,
      'WBS-PRJ-001.01.01',
      'WBS-PRJ-001.01.02',
    ]);
    expect(unit).toMatchObject({ level: 3, parentId: floor2.id, wbsId: 'WBS-PRJ-001.01.02.01' });
    const structure = (await api(token).get(project.id)).body.data;
    expect(structure.items.map(({ id }) => id)).toEqual([tower.id, floor1.id, floor2.id, unit.id]);
  });

  test('a number is never given again after the last sibling is deleted', async () => {
    const { project, token } = await addProject();
    await add(token, project.id, item({ code: 'A' }));
    const second = (await add(token, project.id, item({ code: 'B' }))).body.data;
    await StructureItem.destroy({ where: { id: second.id } });
    const third = (await add(token, project.id, item({ code: 'C' }))).body.data;
    expect(third).toMatchObject({ sequenceNumber: 3, wbsId: 'WBS-PRJ-001.03' });
  });

  test('numbers grow past 99 with at least two digits', async () => {
    const { project, token } = await addProject();
    await addStructure(project, { lastChildNumber: 99 });
    const res = await add(token, project.id, item());
    expect(res.body.data).toMatchObject({ sequenceNumber: 100, wbsId: 'WBS-PRJ-001.100' });
  });

  test('specifications are saved with the new item, in their order', async () => {
    const { project, token } = await addProject();
    const specifications = [
      { name: 'Total Area', value: '10,000 sq.ft.' },
      { name: 'Type', value: 'Residential' },
    ];
    const res = await add(token, project.id, item({ specifications }));
    expect(res.body.data.specifications).toEqual(specifications);
    const rows = await StructureItemSpecification.findAll({
      where: { structureItemId: res.body.data.id },
      order: [['position', 'ASC']],
    });
    expect(rows.map(({ position, name }) => [position, name])).toEqual([
      [1, 'Total Area'],
      [2, 'Type'],
    ]);
  });

  describe('codes', () => {
    test.each(['T-A', 't-a', 'T-Á', ' T-A '])(
      'a sibling code %j that is already used is refused',
      async (code) => {
        const { project, token } = await addProject();
        await add(token, project.id, item());
        const res = await add(token, project.id, item({ code }));
        expect(res.status).toBe(422);
        expect(res.body).toEqual(fieldBody({ code: [m.code.taken] }));
      },
    );

    test('the same code under another parent is accepted', async () => {
      const { project, token } = await addProject();
      const a = (await add(token, project.id, item({ code: 'T-A' }))).body.data;
      const b = (await add(token, project.id, item({ code: 'T-B' }))).body.data;
      for (const parent of [a, b]) {
        const res = await add(token, project.id, item({ parentId: parent.id, code: 'FL-01' }));
        expect(res.status).toBe(201);
      }
    });
  });

  describe('limits', () => {
    test('an item below level 3 is refused', async () => {
      const { project, token } = await addProject();
      const structure = await addStructure(project);
      const tower = await addItem(structure, null);
      const floor = await addItem(structure, tower);
      const unit = await addItem(structure, floor);
      const res = await add(token, project.id, item({ parentId: unit.id }));
      expect(res.status).toBe(409);
      expect(res.body).toEqual(conflictBody(m.tooDeep));
    });

    test(`the ${PROJECT_STRUCTURE_LIMITS.maxItemsPerProject}th item is accepted, the next refused`, async () => {
      const { project, token } = await addProject();
      const max = PROJECT_STRUCTURE_LIMITS.maxItemsPerProject;
      const structure = await addStructure(project, { lastChildNumber: max - 1 });
      await StructureItem.bulkCreate(
        Array.from({ length: max - 1 }, (_, i) => ({
          projectStructureId: structure.id,
          level: 1,
          sequenceNumber: i + 1,
          position: i + 1,
          itemType: 'Tower',
          name: `Tower ${i + 1}`,
          code: `T-${i + 1}`,
        })),
      );
      expect((await add(token, project.id, item({ code: 'LAST' }))).status).toBe(201);
      const res = await add(token, project.id, item({ code: 'ONE-MORE' }));
      expect(res.status).toBe(409);
      expect(res.body).toEqual(conflictBody(m.tooManyItems));
      expect(await StructureItem.count({ where: { projectStructureId: structure.id } })).toBe(max);
    });
  });

  describe('validation', () => {
    test('each field returns its shared message', async () => {
      const { project, token } = await addProject();
      const res = await add(token, project.id, {
        parentId: 0,
        itemType: '',
        name: 'a'.repeat(61),
        code: '  ',
        specifications: [
          { name: 'Area', value: '' },
          { name: 'AREA', value: 'x' },
        ],
      });
      expect(res.status).toBe(422);
      expect(res.body.error.fields).toEqual({
        parentId: [m.parentId.invalid],
        itemType: [m.itemType.required],
        name: [m.name.max],
        code: [m.code.required],
        'specifications.0.value': [m.specificationValue.required],
        'specifications.1.name': [m.specificationName.taken],
      });
    });

    test('a level sent by the client is refused', async () => {
      const { project, token } = await addProject();
      const res = await add(token, project.id, item({ level: 2 }));
      expect(res.body.error.fields).toEqual({ level: [commonMessages.unknownField] });
    });
  });

  describe('access', () => {
    test('an unknown parent, or one of another project, is not found and nothing is saved', async () => {
      const { project, token } = await addProject();
      const other = await addProject();
      const otherTower = (await add(other.token, other.project.id, item())).body.data;
      for (const parentId of [otherTower.id, 999999999]) {
        const res = await add(token, project.id, item({ parentId }));
        expect(res.status).toBe(404);
      }
      expect(await ProjectStructure.count({ where: { projectId: project.id } })).toBe(0);
    });

    test('a Project Manager may add; a Member gets 403', async () => {
      const { project, organization } = await addProject();
      const manager = await addMember(organization, 'Project Manager');
      const member = await addMember(organization, 'Member');
      expect((await add(manager.token, project.id, item())).status).toBe(201);
      const res = await add(member.token, project.id, item({ code: 'T-B' }));
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    test('a project of another organization is not found', async () => {
      const mine = await addProject();
      const other = await addProject();
      expect((await add(mine.token, other.project.id, item())).status).toBe(404);
    });
  });

  test('two first items at once both succeed in one structure, with numbers 1 and 2', async () => {
    const { project, token } = await addProject();
    const results = await Promise.all([
      add(token, project.id, item({ code: 'T-A' })),
      add(token, project.id, item({ code: 'T-B' })),
    ]);
    expect(results.map(({ status }) => status)).toEqual([201, 201]);
    expect(results.map(({ body }) => body.data.sequenceNumber).sort()).toEqual([1, 2]);
    expect(await ProjectStructure.count({ where: { projectId: project.id } })).toBe(1);
  });
});
