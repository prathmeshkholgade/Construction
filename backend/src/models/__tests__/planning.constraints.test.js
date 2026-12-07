import { QueryTypes, Transaction } from 'sequelize';
import {
  createAssignedPerson,
  createOrganization,
  createPartner,
  createPartnerContact,
  createProject,
  createProjectPartner,
  createUser,
} from '../../test/factories.js';
import {
  Activity,
  ActivityDependency,
  ActivityLocation,
  Project,
  ProjectPlan,
  ProjectStructure,
  sequelize,
  StructureItem,
  SubActivity,
  SubActivityApproval,
  User,
} from '../index.js';

// What the database itself enforces for Planning & Scheduling (docs/modules/planning/db.md).
// Every test runs in one transaction that is rolled back, at READ COMMITTED like the services
// (docs/execution/wiki/gotchas.md).
let t;
beforeEach(async () => {
  t = await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED });
});
afterEach(() => t.rollback());
afterAll(() => sequelize.close());

const UNIQUE = { name: 'SequelizeUniqueConstraintError' };
const FOREIGN_KEY = { name: 'SequelizeForeignKeyConstraintError' };
const check = (constraint) => ({
  parent: expect.objectContaining({
    code: 'ER_CHECK_CONSTRAINT_VIOLATED',
    sqlMessage: expect.stringContaining(constraint),
  }),
});
const select = (sql, replacements = {}) =>
  sequelize.query(sql, { type: QueryTypes.SELECT, replacements, transaction: t });

// 2026-10-12 is a Monday, 2026-10-17 a Saturday and 2026-10-18 a Sunday.
const MONDAY = '2026-10-12';
const SATURDAY = '2026-10-17';
const SUNDAY = '2026-10-18';

let nextNumber = 1;
const number = () => nextNumber++;

/** A project with its plan, one activity, and a partner with one assigned person on it. */
async function createPlan() {
  const owner = await createUser(t);
  const organization = await createOrganization(t, owner);
  const project = await createProject(t, organization, owner);
  const plan = await ProjectPlan.create({ projectId: project.id }, { transaction: t });
  const activity = await addActivity(project, owner);
  const partner = await createPartner(t, organization, owner, { codeNumber: number() });
  const projectPartner = await createProjectPartner(t, project, partner);
  const person = await createAssignedPerson(
    t,
    projectPartner,
    await createPartnerContact(t, partner, { email: `p${number()}@partner.test` }),
  );
  return { owner, organization, project, plan, activity, partner, projectPartner, person };
}

const addActivity = (project, owner, values = {}) => {
  const n = number();
  return Activity.create(
    {
      projectId: project.id,
      codeNumber: n,
      name: `Activity ${n}`,
      position: n,
      createdByUserId: owner.id,
      ...values,
    },
    { transaction: t },
  );
};

const addSubActivity = (activity, owner, values = {}) => {
  const n = number();
  return SubActivity.create(
    {
      activityId: activity.id,
      projectId: activity.projectId,
      codeNumber: n,
      name: `Sub-activity ${n}`,
      position: n,
      lastEditedByUserId: owner.id,
      lastEditedAt: new Date(),
      createdByUserId: owner.id,
      ...values,
    },
    { transaction: t },
  );
};

const planned = (fixture, values = {}) => ({
  plannedStart: MONDAY,
  plannedFinish: SATURDAY,
  projectPartnerId: fixture.projectPartner.id,
  approvalStatus: 'pending',
  ...values,
});

async function createPublishedStructure(project, owner) {
  const structure = await ProjectStructure.create(
    {
      projectId: project.id,
      status: 'published',
      publishedAt: new Date(),
      publishedByUserId: owner.id,
    },
    { transaction: t },
  );
  const tower = await StructureItem.create(
    {
      projectStructureId: structure.id,
      level: 1,
      sequenceNumber: 1,
      position: 1,
      itemType: 'Tower',
      name: 'Tower A',
      code: 'T-A',
    },
    { transaction: t },
  );
  const floor = await StructureItem.create(
    {
      projectStructureId: structure.id,
      parentId: tower.id,
      level: 2,
      sequenceNumber: 1,
      position: 1,
      itemType: 'Floor',
      name: 'Floor 01',
      code: 'FL-01',
    },
    { transaction: t },
  );
  return { structure, tower, floor };
}

const addLocation = (subActivity, structure, item, values = {}) =>
  ActivityLocation.create(
    {
      subActivityId: subActivity.id,
      projectId: subActivity.projectId,
      structureId: structure.id,
      structureItemId: item.id,
      itemLevel: item.level,
      position: 1,
      ...values,
    },
    { transaction: t },
  );

const addDependency = (successor, predecessor, values = {}) =>
  ActivityDependency.create(
    {
      projectId: successor.projectId,
      successorId: successor.id,
      predecessorId: predecessor.id,
      position: 1,
      ...values,
    },
    { transaction: t },
  );

describe('project_plans', () => {
  test('a new plan has used no code yet', async () => {
    const { plan } = await createPlan();
    await plan.reload({ transaction: t });
    expect(plan.lastActivityNumber).toBe(0);
  });

  test('a project has at most one plan', async () => {
    const { project } = await createPlan();
    await expect(
      ProjectPlan.create({ projectId: project.id }, { transaction: t }),
    ).rejects.toMatchObject(UNIQUE);
  });

  test('a project with a plan cannot be deleted', async () => {
    const { project } = await createPlan();
    await expect(
      Project.destroy({ where: { id: project.id }, transaction: t }),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('activities', () => {
  test('an activity needs its project to have a plan', async () => {
    const owner = await createUser(t);
    const project = await createProject(t, await createOrganization(t, owner), owner);
    await expect(addActivity(project, owner)).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('codes are unique per project and free in another project', async () => {
    const { project, owner } = await createPlan();
    await addActivity(project, owner, { codeNumber: 900 });
    await expect(addActivity(project, owner, { codeNumber: 900 })).rejects.toMatchObject(UNIQUE);
    const other = await createPlan();
    await expect(
      addActivity(other.project, other.owner, { codeNumber: 900 }),
    ).resolves.toBeDefined();
  });

  test.each([
    ['code number 0', { codeNumber: 0 }, 'chk_activities_code_number'],
    ['position 0', { position: 0 }, 'chk_activities_position'],
  ])('%s is refused', async (_label, values, constraint) => {
    const { project, owner } = await createPlan();
    await expect(addActivity(project, owner, values)).rejects.toMatchObject(check(constraint));
  });

  test('positions are not unique, so a reorder can swap two activities in one statement', async () => {
    const { project, owner } = await createPlan();
    const first = await addActivity(project, owner, { position: 1 });
    const second = await addActivity(project, owner, { position: 2 });
    await sequelize.query(
      `UPDATE activities SET position = CASE id WHEN :first THEN 2 WHEN :second THEN 1 END
       WHERE project_id = :p AND id IN (:first, :second)`,
      { replacements: { first: first.id, second: second.id, p: project.id }, transaction: t },
    );
    const rows = await select('SELECT id FROM activities WHERE id IN (:ids) ORDER BY position', {
      ids: [first.id, second.id],
    });
    expect(rows.map(({ id }) => id)).toEqual([second.id, first.id]);
  });

  test('an activity with sub-activities cannot be deleted on its own', async () => {
    const { activity, owner } = await createPlan();
    await addSubActivity(activity, owner);
    await expect(
      Activity.destroy({ where: { id: activity.id }, transaction: t }),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('sub_activities: scope and codes', () => {
  test('a sub-activity takes its project from its activity', async () => {
    const { activity, owner } = await createPlan();
    const other = await createPlan();
    await expect(
      addSubActivity(activity, owner, { projectId: other.project.id }),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('codes are unique per project', async () => {
    const { activity, owner } = await createPlan();
    await addSubActivity(activity, owner, { codeNumber: 901 });
    await expect(addSubActivity(activity, owner, { codeNumber: 901 })).rejects.toMatchObject(
      UNIQUE,
    );
  });

  test.each([
    ['code number 0', { codeNumber: 0 }, 'chk_sub_activities_code_number'],
    ['position 0', { position: 0 }, 'chk_sub_activities_position'],
  ])('%s is refused', async (_label, values, constraint) => {
    const { activity, owner } = await createPlan();
    await expect(addSubActivity(activity, owner, values)).rejects.toMatchObject(check(constraint));
  });

  test('a new sub-activity is Not planned', async () => {
    const { activity, owner } = await createPlan();
    const sub = await addSubActivity(activity, owner);
    await sub.reload({ transaction: t });
    expect(sub).toMatchObject({
      approvalStatus: 'not_planned',
      plannedStart: null,
      projectPartnerId: null,
    });
  });
});

describe('sub_activities: dates', () => {
  test('Monday to Saturday is accepted, the same day too', async () => {
    const fixture = await createPlan();
    await expect(
      addSubActivity(fixture.activity, fixture.owner, planned(fixture)),
    ).resolves.toBeDefined();
    await expect(
      addSubActivity(
        fixture.activity,
        fixture.owner,
        planned(fixture, { plannedStart: SATURDAY, plannedFinish: SATURDAY }),
      ),
    ).resolves.toBeDefined();
  });

  test.each([
    ['a start without a finish', { plannedFinish: null }, 'chk_sub_activities_dates'],
    ['a finish without a start', { plannedStart: null }, 'chk_sub_activities_dates'],
    [
      'a finish before the start',
      { plannedStart: SATURDAY, plannedFinish: MONDAY },
      'chk_sub_activities_dates',
    ],
    [
      'a Sunday start',
      { plannedStart: SUNDAY, plannedFinish: '2026-10-19' },
      'chk_sub_activities_working_days',
    ],
    ['a Sunday finish', { plannedFinish: SUNDAY }, 'chk_sub_activities_working_days'],
  ])('%s is refused', async (_label, values, constraint) => {
    const fixture = await createPlan();
    await expect(
      addSubActivity(fixture.activity, fixture.owner, planned(fixture, values)),
    ).rejects.toMatchObject(check(constraint));
  });
});

describe('sub_activities: approval status', () => {
  test('dates without an organization stay Not planned', async () => {
    const fixture = await createPlan();
    await expect(
      addSubActivity(
        fixture.activity,
        fixture.owner,
        planned(fixture, { projectPartnerId: null, approvalStatus: 'not_planned' }),
      ),
    ).resolves.toBeDefined();
  });

  test.each([
    ['Pending without dates', { plannedStart: null, plannedFinish: null }],
    ['Pending without an organization', { projectPartnerId: null }],
    [
      'Approved without dates',
      { plannedStart: null, plannedFinish: null, approvalStatus: 'approved' },
    ],
    ['Not planned with dates and an organization', { approvalStatus: 'not_planned' }],
  ])('%s is refused', async (_label, values) => {
    const fixture = await createPlan();
    await expect(
      addSubActivity(fixture.activity, fixture.owner, planned(fixture, values)),
    ).rejects.toMatchObject(check('chk_sub_activities_not_planned'));
  });

  test.each([['approved'], ['rejected']])(
    '%s with dates and an organization is accepted',
    async (status) => {
      const fixture = await createPlan();
      await expect(
        addSubActivity(
          fixture.activity,
          fixture.owner,
          planned(fixture, { approvalStatus: status }),
        ),
      ).resolves.toBeDefined();
    },
  );
});

describe('sub_activities: organization, person and cost', () => {
  test('an organization and person of this project are accepted', async () => {
    const fixture = await createPlan();
    await expect(
      addSubActivity(
        fixture.activity,
        fixture.owner,
        planned(fixture, { assignedPersonId: fixture.person.id, estimatedCost: '1500000.50' }),
      ),
    ).resolves.toBeDefined();
  });

  test("another project's partner is refused", async () => {
    const fixture = await createPlan();
    const other = await createPlan();
    await expect(
      addSubActivity(
        fixture.activity,
        fixture.owner,
        planned(fixture, { projectPartnerId: other.projectPartner.id }),
      ),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('a person of another project partner is refused', async () => {
    const fixture = await createPlan();
    const otherPartner = await createPartner(t, fixture.organization, fixture.owner, {
      codeNumber: number(),
    });
    const otherProjectPartner = await createProjectPartner(t, fixture.project, otherPartner);
    const otherPerson = await createAssignedPerson(
      t,
      otherProjectPartner,
      await createPartnerContact(t, otherPartner, { email: `q${number()}@partner.test` }),
    );
    await expect(
      addSubActivity(
        fixture.activity,
        fixture.owner,
        planned(fixture, { assignedPersonId: otherPerson.id }),
      ),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('a person without an organization is refused', async () => {
    const fixture = await createPlan();
    await expect(
      addSubActivity(fixture.activity, fixture.owner, { assignedPersonId: fixture.person.id }),
    ).rejects.toMatchObject(check('chk_sub_activities_person'));
  });

  test.each([['0'], ['-1']])('estimated cost %s is refused', async (cost) => {
    const fixture = await createPlan();
    await expect(
      addSubActivity(fixture.activity, fixture.owner, { estimatedCost: cost }),
    ).rejects.toMatchObject(check('chk_sub_activities_estimated_cost'));
  });

  test('the largest cost of DECIMAL(15,2) is accepted', async () => {
    const fixture = await createPlan();
    const sub = await addSubActivity(fixture.activity, fixture.owner, {
      estimatedCost: '9999999999999.99',
    });
    await sub.reload({ transaction: t });
    expect(sub.estimatedCost).toBe('9999999999999.99');
  });

  test('an assigned person used by a sub-activity cannot be deleted', async () => {
    const fixture = await createPlan();
    await addSubActivity(
      fixture.activity,
      fixture.owner,
      planned(fixture, { assignedPersonId: fixture.person.id }),
    );
    await expect(fixture.person.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('the last editor cannot be deleted', async () => {
    const fixture = await createPlan();
    const editor = await createUser(t);
    await addSubActivity(fixture.activity, fixture.owner, { lastEditedByUserId: editor.id });
    await expect(User.destroy({ where: { id: editor.id }, transaction: t })).rejects.toMatchObject(
      FOREIGN_KEY,
    );
  });
});

describe('activity_locations', () => {
  async function withStructure() {
    const fixture = await createPlan();
    const sub = await addSubActivity(fixture.activity, fixture.owner);
    const structureParts = await createPublishedStructure(fixture.project, fixture.owner);
    return { ...fixture, sub, ...structureParts };
  }

  test('items of any level of this project are accepted', async () => {
    const { sub, structure, tower, floor } = await withStructure();
    await expect(addLocation(sub, structure, tower, { position: 1 })).resolves.toBeDefined();
    await expect(addLocation(sub, structure, floor, { position: 2 })).resolves.toBeDefined();
  });

  test("another project's structure item is refused", async () => {
    const { sub } = await withStructure();
    const other = await createPlan();
    const { structure, tower } = await createPublishedStructure(other.project, other.owner);
    await expect(addLocation(sub, structure, tower)).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('an item paired with the wrong structure or level is refused', async () => {
    const { sub, structure, tower } = await withStructure();
    await expect(addLocation(sub, structure, tower, { itemLevel: 2 })).rejects.toMatchObject(
      FOREIGN_KEY,
    );
  });

  test('the same item twice is refused', async () => {
    const { sub, structure, tower } = await withStructure();
    await addLocation(sub, structure, tower, { position: 1 });
    await expect(addLocation(sub, structure, tower, { position: 2 })).rejects.toMatchObject(UNIQUE);
  });

  test('positions 1 to 20 are accepted, 0 and 21 are refused, and each only once', async () => {
    const { sub, structure, tower, floor } = await withStructure();
    await expect(addLocation(sub, structure, tower, { position: 20 })).resolves.toBeDefined();
    await expect(addLocation(sub, structure, floor, { position: 20 })).rejects.toMatchObject(
      UNIQUE,
    );
    for (const position of [0, 21]) {
      await expect(addLocation(sub, structure, floor, { position })).rejects.toMatchObject(
        check('chk_activity_locations_position'),
      );
    }
  });

  test('a linked structure item cannot be deleted (DEC-043)', async () => {
    const { sub, structure, floor } = await withStructure();
    await addLocation(sub, structure, floor);
    await expect(floor.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('locations are deleted with their sub-activity', async () => {
    const { sub, structure, tower } = await withStructure();
    await addLocation(sub, structure, tower);
    await sub.destroy({ transaction: t });
    expect(await ActivityLocation.count({ where: { subActivityId: sub.id }, transaction: t })).toBe(
      0,
    );
  });
});

describe('activity_dependencies', () => {
  async function twoSubActivities() {
    const fixture = await createPlan();
    const first = await addSubActivity(fixture.activity, fixture.owner);
    const second = await addSubActivity(fixture.activity, fixture.owner);
    return { ...fixture, first, second };
  }

  test('a dependency with a lead or a lag inside ±365 is accepted', async () => {
    const { first, second } = await twoSubActivities();
    const dependency = await addDependency(second, first, { type: 'ss', lagDays: -365 });
    await dependency.reload({ transaction: t });
    expect(dependency).toMatchObject({ type: 'ss', lagDays: -365 });
  });

  test('the default is finish to start without lag', async () => {
    const { first, second } = await twoSubActivities();
    const dependency = await addDependency(second, first);
    await dependency.reload({ transaction: t });
    expect(dependency).toMatchObject({ type: 'fs', lagDays: 0 });
  });

  test('a link to itself is refused', async () => {
    const { first } = await twoSubActivities();
    await expect(addDependency(first, first)).rejects.toMatchObject(
      check('chk_activity_dependencies_not_self'),
    );
  });

  test.each([[366], [-366]])('lag %i is refused', async (lagDays) => {
    const { first, second } = await twoSubActivities();
    await expect(addDependency(second, first, { lagDays })).rejects.toMatchObject(
      check('chk_activity_dependencies_lag_days'),
    );
  });

  test('the same pair twice is refused', async () => {
    const { first, second } = await twoSubActivities();
    await addDependency(second, first, { position: 1 });
    await expect(addDependency(second, first, { position: 2, type: 'ff' })).rejects.toMatchObject(
      UNIQUE,
    );
  });

  test('position 21 is refused', async () => {
    const { first, second } = await twoSubActivities();
    await expect(addDependency(second, first, { position: 21 })).rejects.toMatchObject(
      check('chk_activity_dependencies_position'),
    );
  });

  test("another project's predecessor is refused", async () => {
    const { second } = await twoSubActivities();
    const other = await createPlan();
    const foreign = await addSubActivity(other.activity, other.owner);
    await expect(addDependency(second, foreign)).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('a sub-activity with dependencies is deleted only after them, on both sides', async () => {
    const { first, second } = await twoSubActivities();
    await addDependency(second, first);
    await expect(first.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
    await ActivityDependency.destroy({ where: { predecessorId: first.id }, transaction: t });
    await first.destroy({ transaction: t });
    expect(await SubActivity.count({ where: { id: first.id }, transaction: t })).toBe(0);
  });
});

describe('sub_activity_approvals', () => {
  const decide = (sub, user, values) =>
    SubActivityApproval.create(
      { subActivityId: sub.id, decidedByUserId: user.id, ...values },
      { transaction: t },
    );

  test('an approval without a note is accepted', async () => {
    const { activity, owner } = await createPlan();
    const sub = await addSubActivity(activity, owner);
    await expect(decide(sub, owner, { decision: 'approved' })).resolves.toBeDefined();
  });

  test('a rejection without a reason is refused', async () => {
    const { activity, owner } = await createPlan();
    const sub = await addSubActivity(activity, owner);
    await expect(decide(sub, owner, { decision: 'rejected' })).rejects.toMatchObject(
      check('chk_sub_activity_approvals_reason'),
    );
    await expect(
      decide(sub, owner, { decision: 'rejected', note: 'Scope must go to contingency.' }),
    ).resolves.toBeDefined();
  });

  test('the history is deleted with its sub-activity, and the decider cannot be deleted', async () => {
    const { activity, owner } = await createPlan();
    const sub = await addSubActivity(activity, owner);
    const approver = await createUser(t);
    await decide(sub, approver, { decision: 'approved' });
    await expect(
      User.destroy({ where: { id: approver.id }, transaction: t }),
    ).rejects.toMatchObject(FOREIGN_KEY);
    await sub.destroy({ transaction: t });
    expect(
      await SubActivityApproval.count({ where: { subActivityId: sub.id }, transaction: t }),
    ).toBe(0);
  });
});

describe('loading the plan', () => {
  test('a sub-activity loads its activity, organization, person, locations, links and history', async () => {
    const fixture = await createPlan();
    const first = await addSubActivity(fixture.activity, fixture.owner);
    const sub = await addSubActivity(
      fixture.activity,
      fixture.owner,
      planned(fixture, { assignedPersonId: fixture.person.id }),
    );
    const { structure, floor } = await createPublishedStructure(fixture.project, fixture.owner);
    await addLocation(sub, structure, floor);
    await addDependency(sub, first);
    await SubActivityApproval.create(
      { subActivityId: sub.id, decidedByUserId: fixture.owner.id, decision: 'approved' },
      { transaction: t },
    );
    const loaded = await SubActivity.findByPk(sub.id, {
      include: [
        'activity',
        'responsibleOrganization',
        'assignedPerson',
        'lastEditedBy',
        { association: 'locations', include: ['structureItem'] },
        { association: 'predecessorLinks', include: ['predecessor'] },
        'approvals',
      ],
      transaction: t,
    });
    expect(loaded.activity.id).toBe(fixture.activity.id);
    expect(loaded.responsibleOrganization.id).toBe(fixture.projectPartner.id);
    expect(loaded.assignedPerson.id).toBe(fixture.person.id);
    expect(loaded.locations.map((l) => l.structureItem.code)).toEqual(['FL-01']);
    expect(loaded.predecessorLinks.map((l) => l.predecessor.id)).toEqual([first.id]);
    expect(loaded.approvals.map((a) => a.decision)).toEqual(['approved']);
    const plan = await ProjectPlan.findOne({
      where: { projectId: fixture.project.id },
      include: ['activities'],
      transaction: t,
    });
    expect(plan.activities.map((a) => a.id)).toEqual([fixture.activity.id]);
  });
});

describe('seeded permissions', () => {
  test.each([['planning.manage'], ['planning.approve']])(
    '%s is granted to exactly three built-in roles',
    async (permission) => {
      const rows = await select(
        `SELECT r.name FROM role_permissions rp
         JOIN roles r ON r.id = rp.role_id
         JOIN permissions p ON p.id = rp.permission_id
         WHERE p.name = :permission AND r.organization_id IS NULL
         ORDER BY r.name`,
        { permission },
      );
      expect(rows.map(({ name }) => name)).toEqual([
        'Administrator',
        'Project Manager',
        'Super Administrator',
      ]);
    },
  );
});
