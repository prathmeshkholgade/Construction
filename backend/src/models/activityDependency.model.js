import { DEPENDENCY_TYPES, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// A predecessor and a successor of the same project (docs/modules/planning/db.md, DEC-041). Both
// keys are composite and exist only in the migration; the associations below are for includes.
export function defineActivityDependency(sequelize) {
  const ActivityDependency = sequelize.define(
    'ActivityDependency',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      successorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      predecessorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      type: {
        type: DataTypes.ENUM(...valuesOf(DEPENDENCY_TYPES)),
        allowNull: false,
        defaultValue: 'fs',
      },
      // Working days; negative is a lead.
      lagDays: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 0 },
      position: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    },
    {
      tableName: 'activity_dependencies',
      indexes: [
        {
          name: 'uq_activity_dependencies_successor_id_predecessor_id',
          unique: true,
          fields: ['successor_id', 'predecessor_id'],
        },
        {
          name: 'uq_activity_dependencies_successor_id_position',
          unique: true,
          fields: ['successor_id', 'position'],
        },
        {
          name: 'idx_activity_dependencies_successor_id_project_id',
          fields: ['successor_id', 'project_id'],
        },
        {
          name: 'idx_activity_dependencies_predecessor_id_project_id',
          fields: ['predecessor_id', 'project_id'],
        },
      ],
    },
  );

  ActivityDependency.associate = (models) => {
    const restrict = { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' };
    ActivityDependency.belongsTo(models.SubActivity, {
      as: 'successor',
      foreignKey: 'successorId',
      ...restrict,
    });
    ActivityDependency.belongsTo(models.SubActivity, {
      as: 'predecessor',
      foreignKey: 'predecessorId',
      ...restrict,
    });
  };

  return ActivityDependency;
}
