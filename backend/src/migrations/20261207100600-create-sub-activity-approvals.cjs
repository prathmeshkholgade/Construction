// Columns, checks and reasons: docs/modules/planning/db.md ("sub_activity_approvals").
// The approval history: one row per approve or reject, never changed (DEC-042).
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'sub_activity_approvals',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        sub_activity_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        decision: { type: Sequelize.ENUM('approved', 'rejected'), allowNull: false },
        // The approve note (optional) or the rejection reason (required).
        note: { type: Sequelize.STRING(1000), allowNull: true },
        decided_by_user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('sub_activity_approvals', {
      name: 'idx_sub_activity_approvals_sub_activity_id',
      fields: ['sub_activity_id'],
    });
    await queryInterface.addIndex('sub_activity_approvals', {
      name: 'idx_sub_activity_approvals_decided_by_user_id',
      fields: ['decided_by_user_id'],
    });
    // Deleted with its sub-activity.
    await queryInterface.addConstraint('sub_activity_approvals', {
      type: 'foreign key',
      name: 'fk_sub_activity_approvals_sub_activities',
      fields: ['sub_activity_id'],
      references: { table: 'sub_activities', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('sub_activity_approvals', {
      type: 'foreign key',
      name: 'fk_sub_activity_approvals_users',
      fields: ['decided_by_user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('sub_activity_approvals', {
      type: 'check',
      name: 'chk_sub_activity_approvals_reason',
      fields: ['decision', 'note'],
      where: Sequelize.literal("decision <> 'rejected' OR note IS NOT NULL"),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('sub_activity_approvals');
  },
};
