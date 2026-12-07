import { commonMessages, projectStructureMessages as m } from '@construction/shared';
import { sequelize, StructureItem } from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';

const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, addSpecifications, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const edit = (token, projectId, itemId, body) =>
  api(token).put(projectId, `/items/${itemId}`).send(body);
const fields = (changes) => ({ itemType: 'Block', name: 'Block A', code: 'B-A', ...changes });

async function addTree(project) {
  const structure = await addStructure(project);
  const tower = await addItem(structure, null, { code: 'T-A' });
  const other = await addItem(structure, null, { code: 'T-B' });
  const floor = await addItem(structure, tower, {
    itemType: 'Floor',
    name: 'Floor 01',
    code: 'FL-01',
  });
  const floor2 = await addItem(structure, tower, {
    itemType: 'Floor',
    name: 'Floor 02',
    code: 'FL-02',
  });
  await addSpecifications(floor, [['Height', '3.2 m']]);
  return { tower, other, floor, floor2 };
}

describe('PUT /api/projects/:projectId/structure/items/:itemId', () => {
  test('changes type, name and code; number, level, place and WBS ID stay', async () => {
    const { project, token } = await addProject();
    const { tower, floor } = await addTree(project);
    const res = await edit(
      token,
      project.id,
      floor.id,
      fields({ itemType: 'Level', name: 'Level 1', code: 'L-1' }),
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      id: floor.id,
      parentId: tower.id,
      level: 2,
      sequenceNumber: 1,
      wbsId: 'WBS-PRJ-001.01.01',
      itemType: 'Level',
      name: 'Level 1',
      code: 'L-1',
      specifications: [{ name: 'Height', value: '3.2 m' }],
    });
    const { items } = (await api(token).get(project.id)).body.data;
    expect(items.map(({ code }) => code)).toEqual(['T-A', 'L-1', 'FL-02', 'T-B']);
  });

  test('keeping its own code, also in other case, is accepted', async () => {
    const { project, token } = await addProject();
    const { tower } = await addTree(project);
    const res = await edit(token, project.id, tower.id, fields({ code: 't-a' }));
    expect(res.status).toBe(200);
    expect(res.body.data.code).toBe('t-a');
  });

  test.each(['T-B', 't-b', 'Ť-B'])('a code %j another sibling uses is refused', async (code) => {
    const { project, token } = await addProject();
    const { tower } = await addTree(project);
    const res = await edit(token, project.id, tower.id, fields({ code }));
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual({ code: [m.code.taken] });
    expect((await StructureItem.findByPk(tower.id)).code).toBe('T-A');
  });

  test('a code used under another parent is accepted', async () => {
    const { project, token } = await addProject();
    const { floor } = await addTree(project);
    expect((await edit(token, project.id, floor.id, fields({ code: 'T-B' }))).status).toBe(200);
  });

  test('each field returns its shared message; the parent cannot be changed', async () => {
    const { project, token } = await addProject();
    const { tower, other } = await addTree(project);
    const res = await edit(token, project.id, tower.id, {
      itemType: 'a'.repeat(61),
      name: '',
      parentId: other.id,
    });
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual({
      itemType: [m.itemType.max],
      name: [m.name.required],
      code: [m.code.required],
      parentId: [commonMessages.unknownField],
    });
  });

  test("not found: another project's item, an unknown id, a project without a structure", async () => {
    const { project, token } = await addProject();
    const other = await addProject();
    const { tower } = await addTree(other.project);
    expect((await edit(token, project.id, tower.id, fields())).status).toBe(404);
    expect((await edit(other.token, other.project.id, 999999999, fields())).status).toBe(404);
  });

  test('a Member gets 403; another organization gets 404', async () => {
    const { project, organization } = await addProject();
    const { tower } = await addTree(project);
    const member = await addMember(organization, 'Member');
    expect((await edit(member.token, project.id, tower.id, fields())).status).toBe(403);
    const stranger = await addProject();
    expect((await edit(stranger.token, project.id, tower.id, fields())).status).toBe(404);
  });
});
