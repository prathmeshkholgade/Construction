// Columns and reasons: docs/modules/auth/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'role_permissions',
      {
        role_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, primaryKey: true },
        permission_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, primaryKey: true },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('role_permissions', {
      name: 'idx_role_permissions_permission_id',
      fields: ['permission_id'],
    });
    await queryInterface.addConstraint('role_permissions', {
      type: 'foreign key',
      name: 'fk_role_permissions_roles',
      fields: ['role_id'],
      references: { table: 'roles', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('role_permissions', {
      type: 'foreign key',
      name: 'fk_role_permissions_permissions',
      fields: ['permission_id'],
      references: { table: 'permissions', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('role_permissions');
  },
};
