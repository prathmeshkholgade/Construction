import { DataTypes } from 'sequelize';

// One per project: the counter of activity codes and the row every plan write locks
// (docs/modules/planning/db.md, DEC-045). The projects table belongs to the project module, so only
// this side of that association is defined here.
export function defineProjectPlan(sequelize) {
  const ProjectPlan = sequelize.define(
    'ProjectPlan',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // Highest code number ever given in this project. Never lowered (DEC-045).
      lastActivityNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    },
    {
      tableName: 'project_plans',
      indexes: [{ name: 'uq_project_plans_project_id', unique: true, fields: ['project_id'] }],
    },
  );

  ProjectPlan.associate = (models) => {
    ProjectPlan.belongsTo(models.Project, {
      as: 'project',
      foreignKey: 'projectId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // Activities point at the plan's project_id (a UNIQUE key), not at its id.
    ProjectPlan.hasMany(models.Activity, {
      as: 'activities',
      foreignKey: 'projectId',
      sourceKey: 'projectId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return ProjectPlan;
}
