import { PERMISSIONS, projectStructureMessages as m } from '@construction/shared';
import { sequelize, StructureItemSpecification } from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';
import { saveItemSpecifications } from '../projectStructure.service.js';

const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, addSpecifications, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const save = (token, projectId, itemId, specifications) =>
  api(token).put(projectId, `/items/${itemId}/specifications`).send({ specifications });
const stored = async (itemId) =>
  (
    await StructureItemSpecification.findAll({
      where: { structureItemId: itemId },
      order: [['position', 'ASC']],
    })
  ).map(({ position, name, value }) => [position, name, value]);

async function addUnit(project) {
  const structure = await addStructure(project);
  const unit = await addItem(structure, null, { itemType: 'Unit', code: 'U-1' });
  await addSpecifications(unit, [
    ['Type', '2BHK'],
    ['Area', '1,200 sq.ft.'],
  ]);
  return unit;
}

describe('PUT /api/projects/:projectId/structure/items/:itemId/specifications', () => {
  test('replaces the list: rows added, changed, reordered and removed at once', async () => {
    const { project, token } = await addProject();
    const unit = await addUnit(project);
    const specifications = [
      { name: 'Area', value: '1,250 sq.ft.' },
      { name: 'Facing', value: 'East' },
    ];
    const res = await save(token, project.id, unit.id, specifications);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: unit.id, wbsId: 'WBS-PRJ-001.01', specifications });
    expect(await stored(unit.id)).toEqual([
      [1, 'Area', '1,250 sq.ft.'],
      [2, 'Facing', 'East'],
    ]);
  });

  test('names can swap places without a clash', async () => {
    const { project, token } = await addProject();
    const unit = await addUnit(project);
    const res = await save(token, project.id, unit.id, [
      { name: 'Area', value: '1,200 sq.ft.' },
      { name: 'Type', value: '2BHK' },
    ]);
    expect(res.status).toBe(200);
    expect((await stored(unit.id)).map(([, name]) => name)).toEqual(['Area', 'Type']);
  });

  test('an empty list removes every specification', async () => {
    const { project, token } = await addProject();
    const unit = await addUnit(project);
    const res = await save(token, project.id, unit.id, []);
    expect(res.body.data.specifications).toEqual([]);
    expect(await stored(unit.id)).toEqual([]);
  });

  test('20 rows are accepted, 21 refused', async () => {
    const { project, token } = await addProject();
    const unit = await addUnit(project);
    const rows = Array.from({ length: 21 }, (_, i) => ({ name: `Spec ${i + 1}`, value: 'x' }));
    expect((await save(token, project.id, unit.id, rows.slice(0, 20))).status).toBe(200);
    const res = await save(token, project.id, unit.id, rows);
    expect(res.body.error.fields).toEqual({ specifications: [m.specifications.max] });
    expect(await stored(unit.id)).toHaveLength(20);
  });

  test('validation messages are on the right row, and nothing is changed', async () => {
    const { project, token } = await addProject();
    const unit = await addUnit(project);
    const res = await save(token, project.id, unit.id, [
      { name: 'Área', value: 'x' },
      { name: 'Type', value: 'b'.repeat(101) },
      { name: 'AREA', value: 'y' },
    ]);
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual({
      'specifications.1.value': [m.specificationValue.max],
      'specifications.2.name': [m.specificationName.taken],
    });
    expect(await stored(unit.id)).toHaveLength(2);
  });

  test('a duplicate that reaches the database is a 422 on the repeating row', async () => {
    // Joi refuses these first; calling the service directly checks the UNIQUE key's answer.
    const { project, organization } = await addProject();
    const unit = await addUnit(project);
    const auth = {
      organizationId: organization.id,
      permissions: [PERMISSIONS.projectStructureManage],
    };
    await expect(
      saveItemSpecifications(auth, project.id, unit.id, {
        specifications: [
          { name: 'Area', value: 'x' },
          { name: 'Type', value: 'y' },
          { name: 'área', value: 'z' },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      fields: { 'specifications.2.name': [m.specificationName.taken] },
    });
    expect(await stored(unit.id)).toEqual([
      [1, 'Type', '2BHK'],
      [2, 'Area', '1,200 sq.ft.'],
    ]);
  });

  test("not found: another project's item or an unknown id", async () => {
    const { project, token } = await addProject();
    const other = await addProject();
    const unit = await addUnit(other.project);
    expect((await save(token, project.id, unit.id, [])).status).toBe(404);
    expect((await save(other.token, other.project.id, 999999999, [])).status).toBe(404);
    expect(await stored(unit.id)).toHaveLength(2);
  });

  test('a Member gets 403; another organization gets 404', async () => {
    const { project, organization } = await addProject();
    const unit = await addUnit(project);
    const member = await addMember(organization, 'Member');
    expect((await save(member.token, project.id, unit.id, [])).status).toBe(403);
    const stranger = await addProject();
    expect((await save(stranger.token, project.id, unit.id, [])).status).toBe(404);
  });
});
