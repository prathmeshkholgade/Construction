// Columns, checks and reasons: docs/modules/project-structure/db.md
// This module only points at projects.id; the projects table belongs to the project module.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'project_structures',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        status: {
          type: Sequelize.ENUM('draft', 'published'),
          allowNull: false,
          defaultValue: 'draft',
        },
        published_at: { type: Sequelize.DATE, allowNull: true },
        published_by_user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        // Highest sequence number ever given to a level 1 item. Never lowered (DEC-032).
        last_child_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('project_structures', {
      name: 'uq_project_structures_project_id',
      unique: true,
      fields: ['project_id'],
    });
    await queryInterface.addIndex('project_structures', {
      name: 'idx_project_structures_published_by_user_id',
      fields: ['published_by_user_id'],
    });
    await queryInterface.addConstraint('project_structures', {
      type: 'foreign key',
      name: 'fk_project_structures_projects',
      fields: ['project_id'],
      references: { table: 'projects', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('project_structures', {
      type: 'foreign key',
      name: 'fk_project_structures_users',
      fields: ['published_by_user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // Published exactly when there is a date, and a date exactly when there is a user.
    await queryInterface.addConstraint('project_structures', {
      type: 'check',
      name: 'chk_project_structures_published',
      fields: ['status', 'published_at', 'published_by_user_id'],
      where: Sequelize.literal(
        "(status = 'published') = (published_at IS NOT NULL) AND (published_at IS NULL) = (published_by_user_id IS NULL)",
      ),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('project_structures');
  },
};
