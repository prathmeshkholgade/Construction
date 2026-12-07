import {
  commonMessages,
  LIMITS,
  partnerContactMessages as cm,
  partnerMessages as pm,
} from '@construction/shared';
import { AssignedPerson, Organization, ProjectPartner, sequelize } from '../../../models/index.js';
import { createPartner, createProject, createProjectPartner } from '../../../test/factories.js';
import { createProjectApi, errorBody } from '../../../test/projectApi.js';

// PROJ-005: the organization picker and adding an existing partner to a project.
const api = createProjectApi();
afterAll(async () => {
  await api.users.cleanUp();
  await sequelize.close();
});

async function setUp() {
  const context = await api.addOrganization();
  const project = await createProject(undefined, context.organization, context.owner);
  let code = 0;
  const partner = (changes) =>
    createPartner(undefined, context.organization, context.owner, {
      codeNumber: (code += 1),
      ...changes,
    });
  return { ...context, project, partner };
}
const base = (project) => `/api/projects/${project.id ?? project}/partners`;
const available = (token, project, search) =>
  api
    .call(token)
    .get(`${base(project)}/available`)
    .query(search === undefined ? {} : { search });
const choose = (token, project, body) => api.call(token).post(base(project)).send(body);
const names = (res) => res.body.data.map(({ name }) => name);

/** The organization is suspended between authorize and the locked read inside the transaction. */
function suspendDuringTransaction() {
  const real = Organization.findByPk.bind(Organization);
  return jest
    .spyOn(Organization, 'findByPk')
    .mockImplementation((id, options) =>
      options?.lock ? Promise.resolve({ id, status: 'suspended' }) : real(id, options),
    );
}

describe('GET /api/projects/:projectId/partners/available', () => {
  test('lists the partners not on this project, by name then code, with the option shape', async () => {
    const context = await setUp();
    const zenith = await context.partner({ name: 'Zenith', type: 'consultant' });
    const apex = await context.partner({ name: 'Apex' });
    const onProject = await context.partner({ name: 'Beta' });
    await createProjectPartner(undefined, context.project, onProject);
    // On another project of the organization only: still available here.
    const other = await createProject(undefined, context.organization, context.owner, {
      codeNumber: 2,
    });
    await createProjectPartner(undefined, other, zenith);
    await setUp().then(({ partner }) => partner({ name: 'Another organization' }));

    const res = await available(context.token, context.project);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: [
        { id: apex.id, code: 'PTR-002', name: 'Apex', type: 'contractor' },
        { id: zenith.id, code: 'PTR-001', name: 'Zenith', type: 'consultant' },
      ],
      meta: { total: 2 },
    });
  });

  test('the search matches part of the name, ignoring case', async () => {
    const context = await setUp();
    await context.partner({ name: 'Apex Builders' });
    await context.partner({ name: 'Builders Guild' });
    await context.partner({ name: 'Zenith' });
    const res = await available(context.token, context.project, 'BUILD');
    expect(names(res)).toEqual(['Apex Builders', 'Builders Guild']);
    expect(res.body.meta).toEqual({ total: 2 });
    expect((await available(context.token, context.project, '  ')).body.meta.total).toBe(3);
  });

  test('% and _ in the search are taken literally', async () => {
    const context = await setUp();
    for (const name of ['100% Steel', '100 Steel', 'A_B Works', 'AxB Works', 'Back\\slash']) {
      await context.partner({ name });
    }
    expect(names(await available(context.token, context.project, '%'))).toEqual(['100% Steel']);
    expect(names(await available(context.token, context.project, 'A_B'))).toEqual(['A_B Works']);
    expect(names(await available(context.token, context.project, '\\'))).toEqual(['Back\\slash']);
  });

  test('at most 50 are returned, and meta.total counts every match', async () => {
    const context = await setUp();
    const max = LIMITS.availablePartners.max;
    for (let i = 1; i <= max + 1; i += 1) {
      await context.partner({ name: `Firm ${String(i).padStart(2, '0')}` });
    }
    const res = await available(context.token, context.project);
    expect(res.body.data).toHaveLength(max);
    expect(res.body.data[0].name).toBe('Firm 01');
    expect(res.body.meta).toEqual({ total: max + 1 });
  });

  test('a search that is too long gets the shared message', async () => {
    const { token, project } = await setUp();
    expect((await available(token, project, 'a'.repeat(151))).body).toEqual(
      errorBody('VALIDATION_ERROR', { search: [pm.search.invalid] }),
    );
  });
});

describe('POST /api/projects/:projectId/partners', () => {
  test('adds the partner as active with its role and assigns its primary contact', async () => {
    const context = await setUp();
    const partner = await context.partner({ name: 'Apex' });
    const res = await choose(context.token, context.project, {
      partnerId: partner.id,
      partnerRole: 'subcontractor',
      projectRole: 'Site Lead',
    });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      partnerId: partner.id,
      code: 'PTR-001',
      partnerRole: 'subcontractor',
      status: 'active',
      activeMemberCount: 1,
      primaryContact: { id: partner.primaryContactId, projectRole: 'Site Lead' },
      members: [{ contactId: partner.primaryContactId, isPrimary: true, status: 'active' }],
    });
    const projectPartner = await ProjectPartner.findOne({
      where: { projectId: context.project.id, partnerId: partner.id },
    });
    expect(projectPartner.organizationId).toBe(context.organization.id);
  });

  test('the project role is optional', async () => {
    const context = await setUp();
    const partner = await context.partner();
    const res = await choose(context.token, context.project, {
      partnerId: partner.id,
      partnerRole: 'architect',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.primaryContact.projectRole).toBeNull();
  });

  test('a partner inactive on another project starts active here', async () => {
    const context = await setUp();
    const partner = await context.partner();
    const other = await createProject(undefined, context.organization, context.owner, {
      codeNumber: 2,
    });
    await createProjectPartner(undefined, other, partner, { status: 'inactive' });
    const res = await choose(context.token, context.project, {
      partnerId: partner.id,
      partnerRole: 'architect',
    });
    expect(res.body.data.status).toBe('active');
  });

  test('a partner already on this project is a 422, also when two requests race', async () => {
    const context = await setUp();
    const partner = await context.partner();
    const body = { partnerId: partner.id, partnerRole: 'architect' };
    const [first, second] = await Promise.all([
      choose(context.token, context.project, body),
      choose(context.token, context.project, body),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 422]);
    const again = await choose(context.token, context.project, body);
    for (const refused of [first.status === 422 ? first : second, again]) {
      expect(refused.body).toEqual(
        errorBody('VALIDATION_ERROR', { partnerId: [pm.partnerId.alreadyOnProject] }),
      );
    }
    expect(await AssignedPerson.count({ where: { partnerId: partner.id } })).toBe(1);
  });

  test('a partner of another organization, or one that does not exist, is a 422 on partnerId', async () => {
    const context = await setUp();
    const foreign = await (await setUp()).partner();
    for (const partnerId of [foreign.id, 4294967295]) {
      const res = await choose(context.token, context.project, {
        partnerId,
        partnerRole: 'architect',
      });
      expect(res.body).toEqual(
        errorBody('VALIDATION_ERROR', { partnerId: [pm.partnerId.invalid] }),
      );
    }
    expect(await ProjectPartner.count({ where: { projectId: context.project.id } })).toBe(0);
  });

  test.each([
    ['partnerId', { partnerId: 'x' }, pm.partnerId.invalid],
    ['partnerId', { partnerId: undefined }, pm.partnerId.invalid],
    ['partnerRole', { partnerRole: 'owner' }, pm.partnerRole.invalid],
    ['projectRole', { projectRole: 'a'.repeat(101) }, cm.projectRole.max],
    ['status', { status: 'inactive' }, commonMessages.unknownField],
  ])('validation %s: %j', async (field, changes, message) => {
    const { token, project } = await setUp();
    const res = await choose(token, project, {
      partnerId: 1,
      partnerRole: 'architect',
      ...changes,
    });
    expect(res.status).toBe(422);
    expect(res.body).toEqual(errorBody('VALIDATION_ERROR', { [field]: [message] }));
  });
});

describe('organization suspended during the request', () => {
  test('choosing a partner is refused and nothing is saved', async () => {
    const context = await setUp();
    const partner = await context.partner();
    const spy = suspendDuringTransaction();
    const res = await choose(context.token, context.project, {
      partnerId: partner.id,
      partnerRole: 'architect',
    });
    spy.mockRestore();
    expect(res.status).toBe(403);
    expect(res.body).toEqual(errorBody('ORGANIZATION_SUSPENDED'));
    expect(await ProjectPartner.count({ where: { partnerId: partner.id } })).toBe(0);
  });
});

describe('permissions and organization scoping', () => {
  test('Administrator and Project Manager may list and add; a Member gets 403 on both', async () => {
    const context = await setUp();
    for (const [i, role] of ['Administrator', 'Project Manager'].entries()) {
      const token = await api.tokenWithRole(context.organization, role);
      const partner = await context.partner({ name: `Firm ${i}` });
      expect((await available(token, context.project)).status).toBe(200);
      const res = await choose(token, context.project, {
        partnerId: partner.id,
        partnerRole: 'architect',
      });
      expect(res.status).toBe(201);
    }
    const member = await api.tokenWithRole(context.organization, 'Member');
    const partner = await context.partner({ name: 'Refused' });
    expect((await available(member, context.project)).body).toEqual(errorBody('FORBIDDEN'));
    const res = await choose(member, context.project, {
      partnerId: partner.id,
      partnerRole: 'architect',
    });
    expect(res.status).toBe(403);
    expect(await ProjectPartner.count({ where: { partnerId: partner.id } })).toBe(0);
  });

  test('a project of another organization and one that does not exist give the same 404', async () => {
    const other = await setUp();
    const { token, partner } = await setUp();
    const ours = await partner();
    const body = { partnerId: ours.id, partnerRole: 'architect' };
    const notOurs = await choose(token, other.project, body);
    expect(notOurs.status).toBe(404);
    expect(notOurs.body).toEqual(errorBody('NOT_FOUND'));
    expect((await choose(token, 4294967295, body)).body).toEqual(notOurs.body);
    expect((await available(token, other.project)).body).toEqual(notOurs.body);
    expect(await ProjectPartner.count({ where: { partnerId: ours.id } })).toBe(0);
  });

  test('no login is a 401', async () => {
    const { project } = await setUp();
    expect((await available('nope', project)).status).toBe(401);
  });
});
