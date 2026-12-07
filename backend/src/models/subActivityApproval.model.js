import { APPROVAL_DECISIONS, PLANNING_LIMITS, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// The approval history: one row per approve or reject, never changed (docs/modules/planning/db.md,
// DEC-042). created_at is when the decision was made.
export function defineSubActivityApproval(sequelize) {
  const SubActivityApproval = sequelize.define(
    'SubActivityApproval',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      subActivityId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      decision: { type: DataTypes.ENUM(...valuesOf(APPROVAL_DECISIONS)), allowNull: false },
      // The approve note (optional) or the rejection reason (required, chk_sub_activity_approvals_reason).
      note: { type: DataTypes.STRING(PLANNING_LIMITS.approvalNote), allowNull: true },
      // Set from the logged-in user, never from the request body.
      decidedByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    },
    {
      tableName: 'sub_activity_approvals',
      indexes: [
        { name: 'idx_sub_activity_approvals_sub_activity_id', fields: ['sub_activity_id'] },
        { name: 'idx_sub_activity_approvals_decided_by_user_id', fields: ['decided_by_user_id'] },
      ],
    },
  );

  SubActivityApproval.associate = (models) => {
    SubActivityApproval.belongsTo(models.SubActivity, {
      as: 'subActivity',
      foreignKey: 'subActivityId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    SubActivityApproval.belongsTo(models.User, {
      as: 'decidedBy',
      foreignKey: 'decidedByUserId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return SubActivityApproval;
}
