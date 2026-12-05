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
  });
});
