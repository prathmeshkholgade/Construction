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
      name: { type: DataTypes.STRING(150), allowNull: false },
      type: {
        type: DataTypes.ENUM(
          'residential',
          'commercial',
          'industrial',
          'infrastructure',
          'mixed_use',
          'other',
        ),
        allowNull: false,
      },
      location: { type: DataTypes.STRING(255), allowNull: false },
      value: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
      currency: { type: DataTypes.ENUM('INR'), allowNull: false, defaultValue: 'INR' },
      startDate: { type: DataTypes.DATEONLY, allowNull: false },
      expectedCompletionDate: { type: DataTypes.DATEONLY, allowNull: false },
      description: { type: DataTypes.STRING(500), allowNull: true },
      status: {
        type: DataTypes.ENUM('planning', 'in_progress', 'on_hold', 'completed', 'cancelled'),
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
