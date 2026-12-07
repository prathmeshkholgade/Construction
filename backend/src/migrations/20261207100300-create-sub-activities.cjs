// Columns, checks and reasons: docs/modules/planning/db.md ("sub_activities").
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'sub_activities',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        // Never changes: a sub-activity cannot move to another activity.
        activity_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Copy of the activity's project: the key to the activity forces it (DEC-017).
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Shown as ACT-002. Same counter as activities, never reused (DEC-045).
        code_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        name: { type: Sequelize.STRING(150), allowNull: false },
        position: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        planned_start: { type: Sequelize.DATEONLY, allowNull: true },
        planned_finish: { type: Sequelize.DATEONLY, allowNull: true },
        // The responsible organization: a project partner of this project.
        project_partner_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        // An assigned person of that project partner.
        assigned_person_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        // INR. DECIMAL(15,2) as project value (DEC-006, DEC-044).
        estimated_cost: { type: Sequelize.DECIMAL(15, 2), allowNull: true },
        approval_status: {
          type: Sequelize.ENUM('not_planned', 'pending', 'approved', 'rejected'),
          allowNull: false,
          defaultValue: 'not_planned',
        },
        // The last editor may not approve or reject (DEC-042). Set by the server.
        last_edited_by_user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        last_edited_at: { type: Sequelize.DATE, allowNull: false },
        created_by_user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('sub_activities', {
      name: 'uq_sub_activities_project_id_code_number',
      unique: true,
      fields: ['project_id', 'code_number'],
    });
    // Target of the keys from activity_locations and activity_dependencies.
    await queryInterface.addIndex('sub_activities', {
      name: 'uq_sub_activities_id_project_id',
      unique: true,
      fields: ['id', 'project_id'],
    });
    // Not unique: a reorder rewrites several positions in one statement (DEC-036).
    await queryInterface.addIndex('sub_activities', {
      name: 'idx_sub_activities_activity_id_project_id_position',
      fields: ['activity_id', 'project_id', 'position'],
    });
    await queryInterface.addIndex('sub_activities', {
      name: 'idx_sub_activities_project_partner_id_project_id',
      fields: ['project_partner_id', 'project_id'],
    });
    await queryInterface.addIndex('sub_activities', {
      name: 'idx_sub_activities_assigned_person_id_project_partner_id',
      fields: ['assigned_person_id', 'project_partner_id'],
    });
    await queryInterface.addIndex('sub_activities', {
      name: 'idx_sub_activities_created_by_user_id',
      fields: ['created_by_user_id'],
    });
    await queryInterface.addIndex('sub_activities', {
      name: 'idx_sub_activities_last_edited_by_user_id',
      fields: ['last_edited_by_user_id'],
    });
    await queryInterface.addConstraint('sub_activities', {
      type: 'foreign key',
      name: 'fk_sub_activities_activities',
      fields: ['activity_id', 'project_id'],
      references: { table: 'activities', fields: ['id', 'project_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // Target from 20261207100200 (decision D1).
    await queryInterface.addConstraint('sub_activities', {
      type: 'foreign key',
      name: 'fk_sub_activities_project_partners',
      fields: ['project_partner_id', 'project_id'],
      references: { table: 'project_partners', fields: ['id', 'project_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // Target from 20261207100200 (decision D1): the person must be of the responsible organization.
    await queryInterface.addConstraint('sub_activities', {
      type: 'foreign key',
      name: 'fk_sub_activities_assigned_people',
      fields: ['assigned_person_id', 'project_partner_id'],
      references: { table: 'assigned_people', fields: ['id', 'project_partner_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('sub_activities', {
      type: 'foreign key',
      name: 'fk_sub_activities_created_by_users',
      fields: ['created_by_user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('sub_activities', {
      type: 'foreign key',
      name: 'fk_sub_activities_last_edited_by_users',
      fields: ['last_edited_by_user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    const checks = {
      chk_sub_activities_dates:
        '(planned_start IS NULL) = (planned_finish IS NULL) AND (planned_finish IS NULL OR planned_finish >= planned_start)',
      // DAYOFWEEK: 1 is Sunday. Working days are Monday to Saturday (DEC-040).
      chk_sub_activities_working_days:
        '(planned_start IS NULL OR DAYOFWEEK(planned_start) <> 1) AND (planned_finish IS NULL OR DAYOFWEEK(planned_finish) <> 1)',
      chk_sub_activities_person: 'assigned_person_id IS NULL OR project_partner_id IS NOT NULL',
      chk_sub_activities_estimated_cost: 'estimated_cost IS NULL OR estimated_cost > 0',
      // Never NULL on either side, so the check is never "unknown" (which MySQL would pass).
      chk_sub_activities_not_planned:
        "(approval_status = 'not_planned') = (planned_start IS NULL OR project_partner_id IS NULL)",
      chk_sub_activities_code_number: 'code_number >= 1',
      chk_sub_activities_position: 'position >= 1',
    };
    for (const [name, condition] of Object.entries(checks)) {
      await queryInterface.addConstraint('sub_activities', {
        type: 'check',
        name,
        fields: [],
        where: Sequelize.literal(condition),
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('sub_activities');
  },
};
