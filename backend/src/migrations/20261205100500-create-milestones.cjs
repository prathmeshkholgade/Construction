// Columns, checks and reasons: docs/modules/project/db.md ("milestones", "Actual date")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'milestones',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Shown as GATE-01. Taken from projects.last_gate_number, never reused.
        gate_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        name: { type: Sequelize.STRING(150), allowNull: false },
        description: { type: Sequelize.STRING(500), allowNull: true },
        planned_date: { type: Sequelize.DATEONLY, allowNull: false },
        status: {
          type: Sequelize.ENUM('upcoming', 'in_progress', 'completed', 'delayed'),
          allowNull: false,
        },
        actual_date: { type: Sequelize.DATEONLY, allowNull: true },
        critical_path_gate: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('milestones', {
      name: 'uq_milestones_project_id_gate_number',
      unique: true,
      fields: ['project_id', 'gate_number'],
    });
    await queryInterface.addIndex('milestones', {
      name: 'idx_milestones_project_id_planned_date_gate_number',
      fields: ['project_id', 'planned_date', 'gate_number'],
    });
    await queryInterface.addConstraint('milestones', {
      type: 'foreign key',
      name: 'fk_milestones_projects',
      fields: ['project_id'],
      references: { table: 'projects', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // Never NULL on either side, so the check is never "unknown" (which MySQL would pass).
    await queryInterface.addConstraint('milestones', {
      type: 'check',
      name: 'chk_milestones_actual_date',
      fields: ['status', 'actual_date'],
      where: Sequelize.literal("(status = 'completed') = (actual_date IS NOT NULL)"),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('milestones');
  },
};
