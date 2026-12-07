import { PLANNING_LIMITS } from '@construction/shared';
import { DataTypes } from 'sequelize';

// A named group of sub-activities (docs/modules/planning/db.md). Its dates and cost are computed
// from its sub-activities, not stored.
export function defineActivity(sequelize) {
  const Activity = sequelize.define(
    'Activity',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // Shown as ACT-001. Taken from project_plans.last_activity_number, never reused.
      codeNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(PLANNING_LIMITS.name), allowNull: false },
      position: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // Set from the logged-in user, never from the request body.
      createdByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    },
    {
      tableName: 'activities',
      indexes: [
        {
          name: 'uq_activities_project_id_code_number',
          unique: true,
          fields: ['project_id', 'code_number'],
        },
        { name: 'uq_activities_id_project_id', unique: true, fields: ['id', 'project_id'] },
        { name: 'idx_activities_project_id_position', fields: ['project_id', 'position'] },
        { name: 'idx_activities_created_by_user_id', fields: ['created_by_user_id'] },
      ],
    },
  );

  Activity.associate = (models) => {
    Activity.belongsTo(models.ProjectPlan, {
      as: 'plan',
      foreignKey: 'projectId',
      targetKey: 'projectId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    Activity.belongsTo(models.User, {
      as: 'createdBy',
      foreignKey: 'createdByUserId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // The key is composite (activity_id, project_id) and exists only in the migration.
    // RESTRICT: the service deletes an activity's sub-activities first (README, "Delete").
    Activity.hasMany(models.SubActivity, {
      as: 'subActivities',
      foreignKey: 'activityId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return Activity;
}
