// Columns and reasons: docs/modules/auth/db.md ("Unique role names")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'roles',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        organization_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        // 0 for built-in roles, because a UNIQUE index treats every NULL as different.
        scope_id: {
          type: 'INT UNSIGNED GENERATED ALWAYS AS (IFNULL(organization_id, 0)) STORED',
          allowNull: false,
        },
        name: { type: Sequelize.STRING(50), allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('roles', {
      name: 'uq_roles_scope_id_name',
      unique: true,
      fields: ['scope_id', 'name'],
    });
    // Target of the foreign key from organization_members.
    await queryInterface.addIndex('roles', {
      name: 'uq_roles_id_scope_id',
      unique: true,
      fields: ['id', 'scope_id'],
    });
    await queryInterface.addIndex('roles', {
      name: 'idx_roles_organization_id',
      fields: ['organization_id'],
    });
    // MySQL refuses CASCADE and SET NULL here: scope_id is generated from this column.
    await queryInterface.addConstraint('roles', {
      type: 'foreign key',
      name: 'fk_roles_organizations',
      fields: ['organization_id'],
      references: { table: 'organizations', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('roles');
  },
};
