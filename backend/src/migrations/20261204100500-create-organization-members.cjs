// Columns and reasons: docs/modules/auth/db.md ("A member cannot hold another organization's role")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'organization_members',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        organization_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        role_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        role_scope_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        last_used_at: { type: Sequelize.DATE(3), allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('organization_members', {
      name: 'uq_organization_members_user_id_organization_id',
      unique: true,
      fields: ['user_id', 'organization_id'],
    });
    await queryInterface.addIndex('organization_members', {
      name: 'idx_organization_members_organization_id',
      fields: ['organization_id'],
    });
    await queryInterface.addIndex('organization_members', {
      name: 'idx_organization_members_role_id_role_scope_id',
      fields: ['role_id', 'role_scope_id'],
    });
    await queryInterface.addConstraint('organization_members', {
      type: 'foreign key',
      name: 'fk_organization_members_users',
      fields: ['user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('organization_members', {
      type: 'foreign key',
      name: 'fk_organization_members_organizations',
      fields: ['organization_id'],
      references: { table: 'organizations', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('organization_members', {
      type: 'foreign key',
      name: 'fk_organization_members_roles',
      fields: ['role_id', 'role_scope_id'],
      references: { table: 'roles', fields: ['id', 'scope_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('organization_members', {
      type: 'check',
      name: 'chk_organization_members_role_scope',
      fields: ['role_scope_id', 'organization_id'],
      where: Sequelize.literal('role_scope_id IN (0, organization_id)'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('organization_members');
  },
};
