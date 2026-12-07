// Columns, checks and reasons: docs/modules/planning/db.md ("activity_dependencies").
// A predecessor and a successor of the same project, saved as the successor's whole list (DEC-041).
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'activity_dependencies',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        successor_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        predecessor_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        type: {
          type: Sequelize.ENUM('fs', 'ss', 'ff', 'sf'),
          allowNull: false,
          defaultValue: 'fs',
        },
        // Working days; negative is a lead.
        lag_days: { type: Sequelize.SMALLINT, allowNull: false, defaultValue: 0 },
        position: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('activity_dependencies', {
      name: 'uq_activity_dependencies_successor_id_predecessor_id',
      unique: true,
      fields: ['successor_id', 'predecessor_id'],
    });
    // With chk_activity_dependencies_position, the database refuses a 21st predecessor.
    await queryInterface.addIndex('activity_dependencies', {
      name: 'uq_activity_dependencies_successor_id_position',
      unique: true,
      fields: ['successor_id', 'position'],
    });
    await queryInterface.addIndex('activity_dependencies', {
      name: 'idx_activity_dependencies_successor_id_project_id',
      fields: ['successor_id', 'project_id'],
    });
    await queryInterface.addIndex('activity_dependencies', {
      name: 'idx_activity_dependencies_predecessor_id_project_id',
      fields: ['predecessor_id', 'project_id'],
    });
    // RESTRICT, not CASCADE: MySQL refuses a referential action on a column used in a CHECK, and
    // both ends are in chk_activity_dependencies_not_self. The service deletes both sides first.
    await queryInterface.addConstraint('activity_dependencies', {
      type: 'foreign key',
      name: 'fk_activity_dependencies_successors',
      fields: ['successor_id', 'project_id'],
      references: { table: 'sub_activities', fields: ['id', 'project_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('activity_dependencies', {
      type: 'foreign key',
      name: 'fk_activity_dependencies_predecessors',
      fields: ['predecessor_id', 'project_id'],
      references: { table: 'sub_activities', fields: ['id', 'project_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    const checks = {
      chk_activity_dependencies_not_self: 'predecessor_id <> successor_id',
      chk_activity_dependencies_lag_days: 'lag_days BETWEEN -365 AND 365',
      chk_activity_dependencies_position: 'position BETWEEN 1 AND 20',
    };
    for (const [name, condition] of Object.entries(checks)) {
      await queryInterface.addConstraint('activity_dependencies', {
        type: 'check',
        name,
        fields: [],
        where: Sequelize.literal(condition),
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('activity_dependencies');
  },
};
