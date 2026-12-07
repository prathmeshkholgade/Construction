import { LIMITS, MILESTONE_STATUSES, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// Columns and reasons: docs/modules/project/db.md ("milestones"). The only record of the module
// that can be deleted (DEC-015).
export function defineMilestone(sequelize) {
  const Milestone = sequelize.define(
    'Milestone',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // Taken from projects.last_gate_number; shown as GATE-01.
      gateNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(LIMITS.milestone.name), allowNull: false },
      description: { type: DataTypes.STRING(LIMITS.milestone.description), allowNull: true },
      plannedDate: { type: DataTypes.DATEONLY, allowNull: false },
      status: { type: DataTypes.ENUM(...valuesOf(MILESTONE_STATUSES)), allowNull: false },
      actualDate: { type: DataTypes.DATEONLY, allowNull: true },
      criticalPathGate: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
      tableName: 'milestones',
      indexes: [
        {
          name: 'uq_milestones_project_id_gate_number',
          unique: true,
          fields: ['project_id', 'gate_number'],
        },
        {
          name: 'idx_milestones_project_id_planned_date_gate_number',
          fields: ['project_id', 'planned_date', 'gate_number'],
        },
      ],
    },
  );

  Milestone.associate = (models) => {
    Milestone.belongsTo(models.Project, {
      as: 'project',
      foreignKey: 'projectId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return Milestone;
}
