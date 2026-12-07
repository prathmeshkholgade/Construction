// Columns and reasons: docs/modules/planning/db.md ("project_plans").
// One per project: the counter of activity codes and the row every plan write locks (DEC-045).
// This module only points at projects.id; the projects table belongs to the project module.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'project_plans',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Highest code number ever given in this project, to an activity or a sub-activity.
        // Never lowered, so a code is never given again after a delete (DEC-045).
        last_activity_number: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    // Also the target of fk_activities_project_plans.
    await queryInterface.addIndex('project_plans', {
      name: 'uq_project_plans_project_id',
      unique: true,
      fields: ['project_id'],
    });
    await queryInterface.addConstraint('project_plans', {
      type: 'foreign key',
      name: 'fk_project_plans_projects',
      fields: ['project_id'],
      references: { table: 'projects', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('project_plans');
  },
};
