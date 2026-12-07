// Columns, checks and reasons: docs/modules/planning/db.md ("activities").
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'activities',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        // Scope: every child of the plan repeats its project (DEC-017).
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Shown as ACT-001. Taken from project_plans.last_activity_number, never reused.
        code_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        name: { type: Sequelize.STRING(150), allowNull: false },
        position: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        created_by_user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('activities', {
      name: 'uq_activities_project_id_code_number',
      unique: true,
      fields: ['project_id', 'code_number'],
    });
    // Target of fk_sub_activities_activities.
    await queryInterface.addIndex('activities', {
      name: 'uq_activities_id_project_id',
      unique: true,
      fields: ['id', 'project_id'],
    });
    // Not unique: a reorder rewrites several positions in one statement (DEC-036).
    await queryInterface.addIndex('activities', {
      name: 'idx_activities_project_id_position',
      fields: ['project_id', 'position'],
    });
    await queryInterface.addIndex('activities', {
      name: 'idx_activities_created_by_user_id',
      fields: ['created_by_user_id'],
    });
    await queryInterface.addConstraint('activities', {
      type: 'foreign key',
      name: 'fk_activities_project_plans',
      fields: ['project_id'],
      references: { table: 'project_plans', field: 'project_id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('activities', {
      type: 'foreign key',
      name: 'fk_activities_users',
      fields: ['created_by_user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('activities', {
      type: 'check',
      name: 'chk_activities_code_number',
      fields: ['code_number'],
      where: Sequelize.literal('code_number >= 1'),
    });
    await queryInterface.addConstraint('activities', {
      type: 'check',
      name: 'chk_activities_position',
      fields: ['position'],
      where: Sequelize.literal('position >= 1'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('activities');
  },
};
