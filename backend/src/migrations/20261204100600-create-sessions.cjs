// Columns and reasons: docs/modules/auth/db.md ("Sessions and refresh tokens")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'sessions',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        organization_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        remember_device: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        expires_at: { type: Sequelize.DATE(3), allowNull: false },
        ended_at: { type: Sequelize.DATE(3), allowNull: true },
        created_at: { type: Sequelize.DATE(3), allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('sessions', {
      name: 'idx_sessions_user_id',
      fields: ['user_id'],
    });
    await queryInterface.addIndex('sessions', {
      name: 'idx_sessions_organization_id',
      fields: ['organization_id'],
    });
    await queryInterface.addConstraint('sessions', {
      type: 'foreign key',
      name: 'fk_sessions_users',
      fields: ['user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('sessions', {
      type: 'foreign key',
      name: 'fk_sessions_organizations',
      fields: ['organization_id'],
      references: { table: 'organizations', field: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('sessions');
  },
};
