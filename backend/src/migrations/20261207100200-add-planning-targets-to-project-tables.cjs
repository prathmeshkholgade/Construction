// Decision D1 of docs/modules/planning/db.md, approved by the product owner on 2026-12-07.
// Three UNIQUE targets on tables of the Project and Project Structure modules, so Planning's
// composite keys force the same project (DEC-017). Indexes only: no column, no data and no
// existing key changes. Each is unique because id is, so it can never refuse a row.
const INDEXES = [
  {
    table: 'project_partners',
    name: 'uq_project_partners_id_project_id',
    fields: ['id', 'project_id'],
  },
  {
    table: 'assigned_people',
    name: 'uq_assigned_people_id_project_partner_id',
    fields: ['id', 'project_partner_id'],
  },
  {
    table: 'project_structures',
    name: 'uq_project_structures_id_project_id',
    fields: ['id', 'project_id'],
  },
];

module.exports = {
  async up(queryInterface) {
    for (const { table, name, fields } of INDEXES) {
      await queryInterface.addIndex(table, { name, unique: true, fields });
    }
  },

  // Runs after Planning's tables are gone (migrations are undone newest first), so no key uses them.
  async down(queryInterface) {
    for (const { table, name } of [...INDEXES].reverse()) {
      await queryInterface.removeIndex(table, name);
    }
  },
};
