import { APPROVAL_STATUSES, PLANNING_LIMITS, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// One piece of planned work (docs/modules/planning/db.md). The keys to the activity, the project
// partner and the assigned person are composite and exist only in the migration; the associations
// below are for includes. The CHECKs (dates, working days, Not planned) are in the migration too.
export function defineSubActivity(sequelize) {
  const SubActivity = sequelize.define(
    'SubActivity',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      activityId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      codeNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(PLANNING_LIMITS.name), allowNull: false },
      position: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      plannedStart: { type: DataTypes.DATEONLY, allowNull: true },
      plannedFinish: { type: DataTypes.DATEONLY, allowNull: true },
      // The responsible organization.
      projectPartnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      assignedPersonId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      estimatedCost: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
      approvalStatus: {
        type: DataTypes.ENUM(...valuesOf(APPROVAL_STATUSES)),
        allowNull: false,
        defaultValue: 'not_planned',
      },
      // The last editor may not approve or reject (DEC-042). Set by the server.
      lastEditedByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      lastEditedAt: { type: DataTypes.DATE, allowNull: false },
      createdByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    },
    {
      tableName: 'sub_activities',
      indexes: [
        {
          name: 'uq_sub_activities_project_id_code_number',
          unique: true,
          fields: ['project_id', 'code_number'],
        },
        { name: 'uq_sub_activities_id_project_id', unique: true, fields: ['id', 'project_id'] },
        {
          name: 'idx_sub_activities_activity_id_project_id_position',
          fields: ['activity_id', 'project_id', 'position'],
        },
        {
          name: 'idx_sub_activities_project_partner_id_project_id',
          fields: ['project_partner_id', 'project_id'],
        },
        {
          name: 'idx_sub_activities_assigned_person_id_project_partner_id',
          fields: ['assigned_person_id', 'project_partner_id'],
        },
        { name: 'idx_sub_activities_created_by_user_id', fields: ['created_by_user_id'] },
        { name: 'idx_sub_activities_last_edited_by_user_id', fields: ['last_edited_by_user_id'] },
      ],
    },
  );

  SubActivity.associate = (models) => {
    const restrict = { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' };
    SubActivity.belongsTo(models.Activity, {
      as: 'activity',
      foreignKey: 'activityId',
      ...restrict,
    });
    SubActivity.belongsTo(models.ProjectPartner, {
      as: 'responsibleOrganization',
      foreignKey: 'projectPartnerId',
      ...restrict,
    });
    SubActivity.belongsTo(models.AssignedPerson, {
      as: 'assignedPerson',
      foreignKey: 'assignedPersonId',
      ...restrict,
    });
    SubActivity.belongsTo(models.User, {
      as: 'createdBy',
      foreignKey: 'createdByUserId',
      ...restrict,
    });
    SubActivity.belongsTo(models.User, {
      as: 'lastEditedBy',
      foreignKey: 'lastEditedByUserId',
      ...restrict,
    });
    SubActivity.hasMany(models.ActivityLocation, {
      as: 'locations',
      foreignKey: 'subActivityId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    SubActivity.hasMany(models.SubActivityApproval, {
      as: 'approvals',
      foreignKey: 'subActivityId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    // RESTRICT on both ends: the service deletes a sub-activity's dependencies first (db.md).
    SubActivity.hasMany(models.ActivityDependency, {
      as: 'predecessorLinks',
      foreignKey: 'successorId',
      ...restrict,
    });
    SubActivity.hasMany(models.ActivityDependency, {
      as: 'successorLinks',
      foreignKey: 'predecessorId',
      ...restrict,
    });
  };

  return SubActivity;
}
