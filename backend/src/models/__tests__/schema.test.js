import { QueryTypes } from 'sequelize';
import { sequelize } from '../index.js';

// The migrated database is the source of truth. These tests fail when a model drifts from it.
const models = Object.values(sequelize.models);
const select = (sql) =>
  sequelize.query(sql, {
    type: QueryTypes.SELECT,
    replacements: { schema: sequelize.config.database },
  });

// Columns that MySQL fills itself, so the model leaves them out.
const GENERATED = { roles: ['scope_id'], structure_items: ['scope_id', 'parent_level'] };

const normalizeType = (type) => type.toLowerCase().replace('integer', 'int').replace(/,\s+/g, ',');

const normalizeDefault = (value) => {
  if (value === undefined || value === null) return null;
  return String(typeof value === 'boolean' ? Number(value) : value);
};

afterAll(() => sequelize.close());

test('there is one model for every table', async () => {
  const tables = await select(
    `SELECT table_name AS name FROM information_schema.tables
     WHERE table_schema = :schema AND table_name NOT LIKE 'sequelize%'`,
  );
  expect(tables.map(({ name }) => name).sort()).toEqual(
    models.map((model) => model.tableName).sort(),
  );
});

test.each(models.map((model) => [model.tableName, model]))(
  '%s: columns match the model',
  async (tableName, model) => {
    const described = await sequelize.getQueryInterface().describeTable(tableName);
    const actual = Object.entries(described)
      .filter(([column]) => !GENERATED[tableName]?.includes(column))
      .map(([column, { type, allowNull, defaultValue, primaryKey }]) => ({
        column,
        type: normalizeType(type),
        allowNull,
        defaultValue: normalizeDefault(defaultValue),
        primaryKey,
      }));
    const expected = Object.values(model.rawAttributes).map((attribute) => ({
      column: attribute.field,
      type: normalizeType(attribute.type.toString({ escape: (value) => sequelize.escape(value) })),
      allowNull: attribute.allowNull !== false,
      defaultValue: normalizeDefault(attribute.defaultValue),
      primaryKey: attribute.primaryKey === true,
    }));
    const byColumn = (a, b) => a.column.localeCompare(b.column);
    expect(actual.sort(byColumn)).toEqual(expected.sort(byColumn));
  },
);

test('indexes match the models', async () => {
  const rows = await select(
    `SELECT index_name AS name, MIN(non_unique) AS nonUnique,
            GROUP_CONCAT(column_name ORDER BY seq_in_index) AS fields
     FROM information_schema.statistics
     WHERE table_schema = :schema AND index_name <> 'PRIMARY' AND table_name NOT LIKE 'sequelize%'
     GROUP BY table_name, index_name`,
  );
  const describeIndex = (name, fields, unique) => `${name} (${fields})${unique ? ' unique' : ''}`;
  const actual = rows.map((row) =>
    describeIndex(row.name, row.fields, Number(row.nonUnique) === 0),
  );
  const expected = models.flatMap((model) =>
    model.options.indexes.map(({ name, fields, unique }) => describeIndex(name, fields, unique)),
  );
  expect(actual.sort()).toEqual(expected.sort());
});

test('foreign keys and their delete rules match the associations', async () => {
  const rows = await select(
    `SELECT k.table_name AS tableName, k.column_name AS columnName,
            k.referenced_table_name AS target, r.delete_rule AS onDelete, r.update_rule AS onUpdate
     FROM information_schema.key_column_usage k
     JOIN information_schema.referential_constraints r
       ON r.constraint_schema = k.constraint_schema AND r.constraint_name = k.constraint_name
     WHERE k.table_schema = :schema AND k.referenced_table_name IS NOT NULL
       AND k.ordinal_position = 1`, // a composite key is compared by its first column
  );
  const actual = rows.map(
    (row) => `${row.tableName}.${row.columnName} > ${row.target} ${row.onDelete} ${row.onUpdate}`,
  );
  // Both sides of an association, because Sequelize silently ignores the second when they differ.
  const describeKey = (table, column, target, { onDelete, onUpdate }) =>
    `${table}.${column} > ${target} ${onDelete} ${onUpdate}`;
  const expected = models.flatMap((model) => [
    ...Object.values(model.associations).flatMap((association) => {
      const { associationType, source, target, identifierField, options } = association;
      if (associationType === 'BelongsTo') {
        return describeKey(source.tableName, identifierField, target.tableName, options);
      }
      if (associationType === 'HasMany') {
        return describeKey(target.tableName, identifierField, source.tableName, options);
      }
      return []; // BelongsToMany: its keys are attributes of the join table, read below
    }),
    ...Object.values(model.rawAttributes)
      .filter((attribute) => attribute.references)
      .map((attribute) =>
        describeKey(model.tableName, attribute.field, attribute.references.model, attribute),
      ),
  ]);
  expect(actual.sort()).toEqual([...new Set(expected)].sort());
});

test('composite keys pair the right columns', async () => {
  // The test above compares keys by their first column; this one pins every column of each
  // composite key (auth role scope, the project module guards and the structure tree, DEC-011,
  // DEC-017, DEC-037).
  const rows = await select(
    `SELECT constraint_name AS name, table_name AS tableName, referenced_table_name AS target,
            GROUP_CONCAT(column_name ORDER BY ordinal_position) AS columns,
            GROUP_CONCAT(referenced_column_name ORDER BY ordinal_position) AS targetColumns
     FROM information_schema.key_column_usage
     WHERE table_schema = :schema AND referenced_table_name IS NOT NULL
     GROUP BY constraint_name, table_name, referenced_table_name
     HAVING COUNT(*) > 1`,
  );
  const actual = rows.map(
    (row) => `${row.name}: ${row.tableName}(${row.columns}) > ${row.target}(${row.targetColumns})`,
  );
  expect(actual.sort()).toEqual(
    [
      'fk_organization_members_roles: organization_members(role_id,role_scope_id) > roles(id,scope_id)',
      'fk_partners_partner_contacts: partners(primary_contact_id,id) > partner_contacts(id,partner_id)',
      'fk_project_partners_projects: project_partners(project_id,organization_id) > projects(id,organization_id)',
      'fk_project_partners_partners: project_partners(partner_id,organization_id) > partners(id,organization_id)',
      'fk_assigned_people_project_partners: assigned_people(project_partner_id,partner_id) > project_partners(id,partner_id)',
      'fk_assigned_people_partner_contacts: assigned_people(partner_contact_id,partner_id) > partner_contacts(id,partner_id)',
      'fk_structure_items_parent: structure_items(parent_id,project_structure_id,parent_level) > structure_items(id,project_structure_id,level)',
      // Planning & Scheduling (docs/modules/planning/db.md)
      'fk_sub_activities_activities: sub_activities(activity_id,project_id) > activities(id,project_id)',
      'fk_sub_activities_project_partners: sub_activities(project_partner_id,project_id) > project_partners(id,project_id)',
      'fk_sub_activities_assigned_people: sub_activities(assigned_person_id,project_partner_id) > assigned_people(id,project_partner_id)',
      'fk_activity_locations_sub_activities: activity_locations(sub_activity_id,project_id) > sub_activities(id,project_id)',
      'fk_activity_locations_structure_items: activity_locations(structure_item_id,structure_id,item_level) > structure_items(id,project_structure_id,level)',
      'fk_activity_locations_project_structures: activity_locations(structure_id,project_id) > project_structures(id,project_id)',
      'fk_activity_dependencies_successors: activity_dependencies(successor_id,project_id) > sub_activities(id,project_id)',
      'fk_activity_dependencies_predecessors: activity_dependencies(predecessor_id,project_id) > sub_activities(id,project_id)',
    ].sort(),
  );
});

test('text is utf8mb4, except the columns that hold only ascii', async () => {
  const rows = await select(
    `SELECT CONCAT(table_name, '.', column_name) AS name, collation_name AS collation
     FROM information_schema.columns
     WHERE table_schema = :schema AND collation_name <> 'utf8mb4_unicode_ci'
       AND table_name NOT LIKE 'sequelize%'`,
  );
  expect(Object.fromEntries(rows.map(({ name, collation }) => [name, collation]))).toEqual({
    'users.email': 'ascii_general_ci',
    'users.password_hash': 'ascii_bin',
    'users.phone_country': 'ascii_bin',
    'users.phone_number': 'ascii_bin',
    'users.photo_file': 'ascii_bin',
    'organizations.business_email': 'ascii_general_ci',
    'organizations.contact_phone_country': 'ascii_bin',
    'organizations.contact_phone_number': 'ascii_bin',
    'organizations.country': 'ascii_bin',
    'organizations.logo_file': 'ascii_bin',
    'refresh_tokens.token_hash': 'ascii_bin',
    'email_verification_codes.email': 'ascii_general_ci',
    'email_verification_codes.code_hash': 'ascii_bin',
    'password_resets.token_hash': 'ascii_bin',
    'partners.email': 'ascii_general_ci',
    'partners.phone_country': 'ascii_bin',
    'partners.phone_number': 'ascii_bin',
    'partners.country': 'ascii_bin',
    'partner_contacts.email': 'ascii_general_ci',
    'partner_contacts.phone_country': 'ascii_bin',
    'partner_contacts.phone_number': 'ascii_bin',
  });
});
