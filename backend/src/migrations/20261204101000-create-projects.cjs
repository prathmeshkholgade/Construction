// Columns, checks and reasons: docs/modules/auth/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'projects',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        organization_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        created_by_user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        code_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        name: { type: Sequelize.STRING(150), allowNull: false },
        type: {
          type: Sequelize.ENUM(
            'residential',
            'commercial',
            'industrial',
            'infrastructure',
            'mixed_use',
            'other',
          ),
          allowNull: false,
        },
        location: { type: Sequelize.STRING(255), allowNull: false },
        value: { type: Sequelize.DECIMAL(15, 2), allowNull: false },
        currency: { type: Sequelize.ENUM('INR'), allowNull: false, defaultValue: 'INR' },
        start_date: { type: Sequelize.DATEONLY, allowNull: false },
        expected_completion_date: { type: Sequelize.DATEONLY, allowNull: false },
        description: { type: Sequelize.STRING(500), allowNull: true },
        status: {
          type: Sequelize.ENUM('planning', 'in_progress', 'on_hold', 'completed', 'cancelled'),
          allowNull: false,
          defaultValue: 'planning',
        },
        progress_percent: {
          type: Sequelize.TINYINT.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('projects', {
      name: 'uq_projects_organization_id_code_number',
      unique: true,
      fields: ['organization_id', 'code_number'],
    });
    await queryInterface.addIndex('projects', {
      name: 'idx_projects_created_by_user_id',
      fields: ['created_by_user_id'],
    });
    await queryInterface.addConstraint('projects', {
      type: 'foreign key',
      name: 'fk_projects_organizations',
      fields: ['organization_id'],
      references: { table: 'organizations', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('projects', {
      type: 'foreign key',
      name: 'fk_projects_users',
      fields: ['created_by_user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('projects', {
      type: 'check',
      name: 'chk_projects_value',
      fields: ['value'],
      where: Sequelize.literal('value > 0'),
    });
    await queryInterface.addConstraint('projects', {
      type: 'check',
      name: 'chk_projects_dates',
      fields: ['start_date', 'expected_completion_date'],
      where: Sequelize.literal('expected_completion_date >= start_date'),
    });
    await queryInterface.addConstraint('projects', {
      type: 'check',
      name: 'chk_projects_progress',
      fields: ['progress_percent'],
      where: Sequelize.literal('progress_percent <= 100'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('projects');
  },
};
