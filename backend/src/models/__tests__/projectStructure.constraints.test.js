import { QueryTypes, Transaction } from 'sequelize';
import { createOrganization, createProject, createUser } from '../../test/factories.js';
import {
  Project,
  ProjectStructure,
  sequelize,
  StructureItem,
  StructureItemSpecification,
  User,
} from '../index.js';

// What the database itself enforces for the project structure (docs/modules/project-structure/db.md).
// Every test runs in one transaction that is rolled back, so nothing is left behind. READ COMMITTED,
// like the services and the auth test helpers: the default REPEATABLE READ takes gap locks that
// deadlock other test files inserting at the end of the same indexes (docs/execution/wiki/gotchas.md).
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

async function createStructure(overrides = {}) {
  const owner = await createUser(t);
  const organization = await createOrganization(t, owner);
  const project = await createProject(t, organization, owner);
  const structure = await ProjectStructure.create(
    { projectId: project.id, ...overrides },
    { transaction: t },
  );
  return { owner, project, structure };
}

let nextNumber = 1;
const addItem = (structure, parent, overrides = {}) => {
  const number = nextNumber++;
  return StructureItem.create(
    {
      projectStructureId: structure.id,
      parentId: parent?.id ?? null,
      level: parent ? parent.level + 1 : 1,
      sequenceNumber: number,
      position: number,
      itemType: 'Floor',
      name: `Floor ${number}`,
      code: `FL-${number}`,
      ...overrides,
    },
    { transaction: t },
  );
};

async function createBranch(structure) {
  const tower = await addItem(structure, null, { itemType: 'Tower', code: 'T-A' });
  const floor = await addItem(structure, tower);
  const unit = await addItem(structure, floor, { itemType: 'Unit' });
  return { tower, floor, unit };
}

describe('project_structures', () => {
  test('a new structure is a draft with no counter used', async () => {
    const { structure } = await createStructure();
    await structure.reload({ transaction: t });
    expect(structure).toMatchObject({
      status: 'draft',
      publishedAt: null,
      publishedByUserId: null,
      lastChildNumber: 0,
    });
  });

  test('a project has at most one structure', async () => {
    const { project } = await createStructure();
    await expect(
      ProjectStructure.create({ projectId: project.id }, { transaction: t }),
    ).rejects.toMatchObject(UNIQUE);
  });

  test('a published structure records who published it and when', async () => {
    const { owner, structure } = await createStructure();
    await expect(
      structure.update(
        { status: 'published', publishedAt: new Date(), publishedByUserId: owner.id },
        { transaction: t },
      ),
    ).resolves.toBeDefined();
  });

  test.each([
    ['published without a date or user', { status: 'published' }],
    ['published without a user', { status: 'published', publishedAt: new Date() }],
    ['a draft with a date', { publishedAt: new Date() }],
  ])('%s is refused', async (label, values) => {
    const { owner } = await createStructure();
    const project = await createProject(t, await createOrganization(t, owner), owner);
    await expect(
      ProjectStructure.create({ projectId: project.id, ...values }, { transaction: t }),
    ).rejects.toMatchObject(check('chk_project_structures_published'));
  });

  test('a draft with a user but no date is refused', async () => {
    const { owner } = await createStructure();
    const other = await createProject(t, await createOrganization(t, owner), owner);
    await expect(
      ProjectStructure.create(
        { projectId: other.id, publishedByUserId: owner.id },
        { transaction: t },
      ),
    ).rejects.toMatchObject(check('chk_project_structures_published'));
  });

  test('a project with a structure cannot be deleted', async () => {
    const { project } = await createStructure();
    await expect(
      Project.destroy({ where: { id: project.id }, transaction: t }),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('the user who published cannot be deleted', async () => {
    const { structure } = await createStructure();
    const publisher = await createUser(t);
    await structure.update(
      { status: 'published', publishedAt: new Date(), publishedByUserId: publisher.id },
      { transaction: t },
    );
    await expect(
      User.destroy({ where: { id: publisher.id }, transaction: t }),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('structure_items: shape of the tree', () => {
  test('MySQL fills scope_id and parent_level', async () => {
    const { structure } = await createStructure();
    const { tower, floor } = await createBranch(structure);
    const rows = await select(
      'SELECT id, scope_id AS scopeId, parent_level AS parentLevel FROM structure_items WHERE id IN (:ids) ORDER BY level',
      { ids: [tower.id, floor.id] },
    );
    expect(rows).toEqual([
      { id: tower.id, scopeId: 0, parentLevel: 0 },
      { id: floor.id, scopeId: tower.id, parentLevel: 1 },
    ]);
  });

  test('a value for a generated column is refused', async () => {
    const { structure } = await createStructure();
    await expect(
      sequelize.query(
        `INSERT INTO structure_items (project_structure_id, level, scope_id, sequence_number,
           position, item_type, name, code, created_at, updated_at)
         VALUES (:s, 1, 5, 1, 1, 'Tower', 'Tower A', 'T-A', NOW(), NOW())`,
        { replacements: { s: structure.id }, transaction: t },
      ),
    ).rejects.toMatchObject({
      parent: expect.objectContaining({ code: 'ER_NON_DEFAULT_VALUE_FOR_GENERATED_COLUMN' }),
    });
  });

  test('a fourth level is refused', async () => {
    const { structure } = await createStructure();
    const { unit } = await createBranch(structure);
    await expect(addItem(structure, unit)).rejects.toMatchObject(
      check('chk_structure_items_level'),
    );
  });

  test('level 0 is refused', async () => {
    const { structure } = await createStructure();
    // parent_level (level - 1) cannot be computed for 0, so MySQL refuses the row before the check runs.
    await expect(addItem(structure, null, { level: 0 })).rejects.toMatchObject({
      parent: expect.objectContaining({ code: 'ER_DATA_OUT_OF_RANGE' }),
    });
  });

  test('a level 1 item with a parent is refused', async () => {
    const { structure } = await createStructure();
    const { tower } = await createBranch(structure);
    await expect(addItem(structure, tower, { level: 1 })).rejects.toMatchObject(
      check('chk_structure_items_root'),
    );
  });

  test('a level 2 item without a parent is refused', async () => {
    const { structure } = await createStructure();
    await expect(addItem(structure, null, { level: 2 })).rejects.toMatchObject(
      check('chk_structure_items_root'),
    );
  });

  test('a child must be exactly one level below its parent', async () => {
    const { structure } = await createStructure();
    const { tower } = await createBranch(structure);
    await expect(addItem(structure, tower, { level: 3 })).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('a parent from another structure is refused', async () => {
    const { structure } = await createStructure();
    const { structure: other } = await createStructure();
    const { tower } = await createBranch(other);
    await expect(addItem(structure, tower)).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('a parent that does not exist is refused', async () => {
    const { structure } = await createStructure();
    await expect(addItem(structure, { id: 4294967295, level: 1 })).rejects.toMatchObject(
      FOREIGN_KEY,
    );
  });

  test.each([
    ['sequence number 0', { sequenceNumber: 0 }, 'chk_structure_items_sequence_number'],
    ['position 0', { position: 0 }, 'chk_structure_items_position'],
  ])('%s is refused', async (label, values, constraint) => {
    const { structure } = await createStructure();
    await expect(addItem(structure, null, values)).rejects.toMatchObject(check(constraint));
  });
});

describe('structure_items: codes, numbers and order among siblings', () => {
  test.each([['T-A'], ['t-a'], ['T-Á'], ['T-A ']])(
    'level 1 code %j clashes with "T-A" (case, accents and trailing spaces ignored)',
    async (code) => {
      const { structure } = await createStructure();
      await addItem(structure, null, { code: 'T-A' });
      await expect(addItem(structure, null, { code })).rejects.toMatchObject(UNIQUE);
    },
  );

  test('the same code is accepted under another parent and in another structure', async () => {
    const { structure } = await createStructure();
    const towerA = await addItem(structure, null, { code: 'T-A' });
    const towerB = await addItem(structure, null, { code: 'T-B' });
    await addItem(structure, towerA, { code: 'FL-01' });
    await expect(addItem(structure, towerB, { code: 'FL-01' })).resolves.toBeDefined();
    const { structure: other } = await createStructure();
    await expect(addItem(other, null, { code: 'T-A' })).resolves.toBeDefined();
  });

  test('two siblings cannot share a sequence number', async () => {
    const { structure } = await createStructure();
    await addItem(structure, null, { sequenceNumber: 7 });
    await expect(addItem(structure, null, { sequenceNumber: 7 })).rejects.toMatchObject(UNIQUE);
  });

  test('items under different parents may share a sequence number', async () => {
    const { structure } = await createStructure();
    const towerA = await addItem(structure, null);
    const towerB = await addItem(structure, null);
    await addItem(structure, towerA, { sequenceNumber: 1 });
    await expect(addItem(structure, towerB, { sequenceNumber: 1 })).resolves.toBeDefined();
  });

  test('positions are not unique, so a reorder can swap two siblings in one statement', async () => {
    const { structure } = await createStructure();
    const first = await addItem(structure, null, { position: 1 });
    const second = await addItem(structure, null, { position: 2 });
    await sequelize.query(
      `UPDATE structure_items SET position = CASE id WHEN :first THEN 2 WHEN :second THEN 1 END
       WHERE project_structure_id = :s AND scope_id = 0`,
      { replacements: { first: first.id, second: second.id, s: structure.id }, transaction: t },
    );
    const rows = await select(
      'SELECT id FROM structure_items WHERE project_structure_id = :s ORDER BY scope_id, position, id',
      { s: structure.id },
    );
    expect(rows.map(({ id }) => id)).toEqual([second.id, first.id]);
  });
});

describe('deleting a branch', () => {
  test('a parent with children cannot be deleted on its own', async () => {
    const { structure } = await createStructure();
    const { tower } = await createBranch(structure);
    await expect(
      StructureItem.destroy({ where: { id: tower.id }, transaction: t }),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('deleting the branch deepest level first removes it with its specifications', async () => {
    const { structure } = await createStructure();
    const { tower, floor, unit } = await createBranch(structure);
    const keep = await addItem(structure, null, { code: 'T-B' });
    await StructureItemSpecification.create(
      { structureItemId: unit.id, position: 1, name: 'Type', value: '2BHK Residential' },
      { transaction: t },
    );
    const ids = [tower.id, floor.id, unit.id];
    await sequelize.query(
      'DELETE FROM structure_items WHERE project_structure_id = :s AND id IN (:ids) ORDER BY level DESC',
      { replacements: { s: structure.id, ids }, transaction: t },
    );
    expect(await StructureItem.count({ where: { id: ids }, transaction: t })).toBe(0);
    expect(
      await StructureItemSpecification.count({
        where: { structureItemId: unit.id },
        transaction: t,
      }),
    ).toBe(0);
    expect(await StructureItem.count({ where: { id: keep.id }, transaction: t })).toBe(1);
  });

  test('the same delete without the deepest-first order is refused', async () => {
    const { structure } = await createStructure();
    const { tower, floor, unit } = await createBranch(structure);
    await expect(
      sequelize.query('DELETE FROM structure_items WHERE id IN (:ids) ORDER BY level ASC', {
        replacements: { ids: [tower.id, floor.id, unit.id] },
        transaction: t,
      }),
    ).rejects.toMatchObject({
      parent: expect.objectContaining({ code: 'ER_ROW_IS_REFERENCED_2' }),
    });
  });

  test('a structure with items cannot be deleted', async () => {
    const { structure } = await createStructure();
    await addItem(structure, null);
    await expect(
      ProjectStructure.destroy({ where: { id: structure.id }, transaction: t }),
    ).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('structure_item_specifications', () => {
  const addSpecification = (item, values) =>
    StructureItemSpecification.create(
      {
        structureItemId: item.id,
        position: 1,
        name: 'Total Area',
        value: '10,000 sq.ft.',
        ...values,
      },
      { transaction: t },
    );

  test('positions 1 to 20 are accepted, 0 and 21 are refused', async () => {
    const { structure } = await createStructure();
    const item = await addItem(structure, null);
    await expect(addSpecification(item, { position: 20, name: 'A' })).resolves.toBeDefined();
    for (const position of [0, 21]) {
      await expect(
        addSpecification(item, { position, name: `P${position}` }),
      ).rejects.toMatchObject(check('chk_structure_item_specifications_position'));
    }
  });

  test('two specifications of one item cannot share a position', async () => {
    const { structure } = await createStructure();
    const item = await addItem(structure, null);
    await addSpecification(item, { position: 1, name: 'A' });
    await expect(addSpecification(item, { position: 1, name: 'B' })).rejects.toMatchObject(UNIQUE);
  });

  test.each([['Total Area'], ['total area'], ['Totál Area']])(
    'name %j clashes with "Total Area" on the same item',
    async (name) => {
      const { structure } = await createStructure();
      const item = await addItem(structure, null);
      await addSpecification(item, { position: 1 });
      await expect(addSpecification(item, { position: 2, name })).rejects.toMatchObject(UNIQUE);
    },
  );

  test('the same name is accepted on another item', async () => {
    const { structure } = await createStructure();
    const first = await addItem(structure, null);
    const second = await addItem(structure, null);
    await addSpecification(first);
    await expect(addSpecification(second)).resolves.toBeDefined();
  });

  test('an item loads its specifications and its parent', async () => {
    const { structure } = await createStructure();
    const { floor } = await createBranch(structure);
    await addSpecification(floor);
    const loaded = await StructureItem.findByPk(floor.id, {
      include: ['parent', 'children', 'specifications', 'structure'],
      transaction: t,
    });
    expect(loaded.parent.code).toBe('T-A');
    expect(loaded.children).toHaveLength(1);
    expect(loaded.specifications.map(({ name }) => name)).toEqual(['Total Area']);
    expect(loaded.structure.id).toBe(structure.id);
  });
});

describe('composite keys', () => {
  test('the key to the parent pairs the right columns', async () => {
    const rows = await select(
      `SELECT GROUP_CONCAT(column_name ORDER BY ordinal_position) AS columns,
              GROUP_CONCAT(referenced_column_name ORDER BY ordinal_position) AS targetColumns
       FROM information_schema.key_column_usage
       WHERE table_schema = :schema AND constraint_name = 'fk_structure_items_parent'`,
      { schema: sequelize.config.database },
    );
    expect(rows).toEqual([
      {
        columns: 'parent_id,project_structure_id,parent_level',
        targetColumns: 'id,project_structure_id,level',
      },
    ]);
  });
});

describe('generated columns', () => {
  // schema.test.js leaves these out of the model comparison, so their definition is checked here.
  test('scope_id and parent_level are stored and computed from parent_id and level', async () => {
    const rows = await select(
      `SELECT column_name AS name, column_type AS type, extra AS extra, generation_expression AS expression
       FROM information_schema.columns
       WHERE table_schema = :schema AND table_name = 'structure_items'
         AND column_name IN ('scope_id', 'parent_level')
       ORDER BY column_name`,
      { schema: sequelize.config.database },
    );
    expect(rows).toEqual([
      {
        name: 'parent_level',
        type: 'tinyint unsigned',
        extra: 'STORED GENERATED',
        expression: '(`level` - 1)',
      },
      {
        name: 'scope_id',
        type: 'int unsigned',
        extra: 'STORED GENERATED',
        expression: 'ifnull(`parent_id`,0)',
      },
    ]);
  });
});

describe('seeded permission', () => {
  test('project_structure.manage is granted to exactly three built-in roles', async () => {
    const rows = await select(
      `SELECT r.name FROM role_permissions rp
       JOIN roles r ON r.id = rp.role_id
       JOIN permissions p ON p.id = rp.permission_id
       WHERE p.name = 'project_structure.manage' AND r.organization_id IS NULL
       ORDER BY r.name`,
    );
    expect(rows.map(({ name }) => name)).toEqual([
      'Administrator',
      'Project Manager',
      'Super Administrator',
    ]);
  });
});
