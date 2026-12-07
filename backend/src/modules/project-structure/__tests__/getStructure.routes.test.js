import { commonMessages, ERROR_CODES } from '@construction/shared';
import request from 'supertest';
import { createApp } from '../../../app.js';
import { REQUESTS_PER_USER_PER_MINUTE } from '../../../middlewares/rateLimiter.js';
import { sequelize } from '../../../models/index.js';
import { createStructureFixtures } from '../../../test/projectStructure.js';

const app = createApp();
const fixtures = createStructureFixtures();
const { addMember, addProject, addStructure, addItem, addSpecifications, api } = fixtures;

afterAll(async () => {
  await fixtures.cleanUp();
  await sequelize.close();
});

const errorBody = (code, fields) => ({
  success: false,
  error: { code, message: ERROR_CODES[code].message, ...(fields && { fields }) },
});

/** Tower 1 > Floor 1 > Unit 1 and Unit 2; Tower 2; with specifications on Unit 1. Published by publisher, if given. */
async function addTree(project, publisher) {
  const structure = await addStructure(
    project,
    publisher
      ? { status: 'published', publishedAt: new Date(), publishedByUserId: publisher.id }
      : {},
  );
  const tower1 = await addItem(structure, null);
  const tower2 = await addItem(structure, null, { name: 'Clubhouse', itemType: 'Clubhouse' });
  const floor = await addItem(structure, tower1, {
    itemType: 'Floor',
    name: 'Floor 01',
    code: 'FL-01',
  });
  const unit1 = await addItem(structure, floor, {
    itemType: 'Unit',
    name: 'Unit 101',
    code: 'U-101',
  });
  const unit2 = await addItem(structure, floor, {
    itemType: 'Unit',
    name: 'Unit 102',
    code: 'U-102',
  });
  await addSpecifications(unit1, [
    ['Type', '2BHK Residential'],
    ['Total Area', '1,200 sq.ft.'],
  ]);
  return { structure, tower1, tower2, floor, unit1, unit2 };
}

describe('GET /api/projects/:projectId/structure', () => {
  test('a project without a structure is an empty draft', async () => {
    const { project, token } = await addProject({ codeNumber: 7, name: 'ABC Residential Tower' });
    const res = await api(token).get(project.id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        projectId: project.id,
        projectName: 'ABC Residential Tower',
        projectCode: 'PRJ-007',
        wbsId: 'WBS-PRJ-007',
        status: 'draft',
        publishedAt: null,
        itemCount: 0,
        levelCount: 0,
        items: [],
      },
    });
  });

  test('returns every item in tree order with its WBS ID and specifications', async () => {
    const { project, token } = await addProject();
    const { tower1, tower2, floor, unit1, unit2 } = await addTree(project);

    const res = await api(token).get(project.id);
    expect(res.status).toBe(200);
    const { items, ...rest } = res.body.data;
    expect(rest).toMatchObject({ status: 'draft', itemCount: 5, levelCount: 3 });
    expect(items.map(({ id }) => id)).toEqual([tower1.id, floor.id, unit1.id, unit2.id, tower2.id]);
    expect(items[2]).toEqual({
      id: unit1.id,
      parentId: floor.id,
      level: 3,
      sequenceNumber: 1,
      wbsId: 'WBS-PRJ-001.01.01.01',
      itemType: 'Unit',
      name: 'Unit 101',
      code: 'U-101',
      specifications: [
        { name: 'Type', value: '2BHK Residential' },
        { name: 'Total Area', value: '1,200 sq.ft.' },
      ],
    });
    expect(items[4]).toMatchObject({
      parentId: null,
      level: 1,
      wbsId: 'WBS-PRJ-001.02',
      specifications: [],
    });
  });

  test('siblings come in their stored order, not their numbers', async () => {
    const { project, token } = await addProject();
    const structure = await addStructure(project);
    const first = await addItem(structure, null, { sequenceNumber: 5, position: 2, code: 'A' });
    const second = await addItem(structure, null, { sequenceNumber: 9, position: 1, code: 'B' });
    const res = await api(token).get(project.id);
    expect(res.body.data.items.map(({ id, wbsId }) => [id, wbsId])).toEqual([
      [second.id, 'WBS-PRJ-001.09'],
      [first.id, 'WBS-PRJ-001.05'],
    ]);
  });

  test('a draft shows its items to a Project Manager but not to a Member', async () => {
    const { project, organization } = await addProject();
    await addTree(project);
    const manager = await addMember(organization, 'Project Manager');
    const member = await addMember(organization, 'Member');

    expect((await api(manager.token).get(project.id)).body.data.itemCount).toBe(5);
    const res = await api(member.token).get(project.id);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'draft',
      itemCount: 0,
      levelCount: 0,
      items: [],
    });
  });

  test('a published structure is shown to a Member', async () => {
    const { project, organization, owner } = await addProject();
    await addTree(project, owner);
    const member = await addMember(organization, 'Member');
    const res = await api(member.token).get(project.id);
    expect(res.body.data).toMatchObject({ status: 'published', itemCount: 5 });
    expect(res.body.data.publishedAt).toEqual(expect.any(String));
  });

  test('a project of another organization is not found', async () => {
    const mine = await addProject();
    const other = await addProject();
    await addTree(other.project);
    expect((await api(mine.token).get(other.project.id)).body).toEqual(errorBody('NOT_FOUND'));
    expect((await api(mine.token).get(999999999)).status).toBe(404);
  });

  test('a project id that is not a number is refused', async () => {
    const { token } = await addProject();
    const res = await api(token).get('abc');
    expect(res.status).toBe(422);
    expect(res.body.error.fields).toEqual({ projectId: [commonMessages.id.invalid] });
  });

  // The shared per-user limiter (middlewares/rateLimiter.js, product owner 2026-12-07): one
  // counter per user for /projects and these routes together.
  test('after 300 requests a minute to /projects and the structure together, a user gets a 429; another user does not', async () => {
    const { project, token, organization } = await addProject();
    const projectUrl = `/api/projects/${project.id}`;
    const half = REQUESTS_PER_USER_PER_MINUTE / 2;
    for (let sent = 0; sent < half; sent += 25) {
      const batch = await Promise.all(
        Array.from({ length: 25 }, () =>
          request(app).get(projectUrl).set('Authorization', `Bearer ${token}`),
        ),
      );
      expect(batch.every(({ status }) => status === 200)).toBe(true);
    }
    for (let sent = 0; sent < half; sent += 25) {
      const batch = await Promise.all(Array.from({ length: 25 }, () => api(token).get(project.id)));
      expect(batch.every(({ status }) => status === 200)).toBe(true);
    }
    const refused = await api(token).get(project.id);
    expect(refused.status).toBe(429);
    expect(refused.body).toEqual(errorBody('TOO_MANY_REQUESTS'));

    const { token: colleague } = await addMember(organization, 'Member');
    expect((await api(colleague).get(project.id)).status).toBe(200);
  });

  test('no token is refused', async () => {
    const { project } = await addProject();
    expect((await api('nope').get(project.id)).body).toEqual(errorBody('UNAUTHORIZED'));
  });
});
