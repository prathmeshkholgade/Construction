import {
  CURRENCIES,
  LIMITS,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  valuesOf,
} from '@construction/shared';
import { DataTypes } from 'sequelize';

export function defineProject(sequelize) {
  const Project = sequelize.define(
    'Project',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      organizationId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // Set from the logged-in user, never from the request body.
      createdByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      codeNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(LIMITS.project.name), allowNull: false },
      type: {
        type: DataTypes.ENUM(...valuesOf(PROJECT_TYPES)),
        allowNull: false,
      },
      location: { type: DataTypes.STRING(LIMITS.project.location), allowNull: false },
      value: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
      currency: {
        type: DataTypes.ENUM(...valuesOf(CURRENCIES)),
        allowNull: false,
        defaultValue: 'INR',
      },
      startDate: { type: DataTypes.DATEONLY, allowNull: false },
      expectedCompletionDate: { type: DataTypes.DATEONLY, allowNull: false },
      description: { type: DataTypes.STRING(LIMITS.project.description), allowNull: true },
      status: {
        type: DataTypes.ENUM(...valuesOf(PROJECT_STATUSES)),
        allowNull: false,
        defaultValue: 'planning',
      },
      progressPercent: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
    },
    {
      tableName: 'projects',
      indexes: [
        {
          name: 'uq_projects_organization_id_code_number',
          unique: true,
          fields: ['organization_id', 'code_number'],
        },
        { name: 'idx_projects_created_by_user_id', fields: ['created_by_user_id'] },
      ],
    },
  );

  Project.associate = (models) => {
    Project.belongsTo(models.Organization, {
      as: 'organization',
      foreignKey: 'organizationId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    Project.belongsTo(models.User, {
      as: 'createdBy',
      foreignKey: 'createdByUserId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return Project;
}
