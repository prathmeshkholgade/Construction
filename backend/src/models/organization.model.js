import { DataTypes } from 'sequelize';

export function defineOrganization(sequelize) {
  const Organization = sequelize.define(
    'Organization',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      ownerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(150), allowNull: false },
      type: {
        type: DataTypes.ENUM(
          'company',
          'partnership',
          'sole_proprietorship',
          'government_body',
          'non_profit',
          'other',
        ),
        allowNull: false,
      },
      businessEmail: { type: DataTypes.STRING(254), allowNull: false },
      contactPhoneCountry: { type: DataTypes.CHAR(2), allowNull: false },
      contactPhoneNumber: { type: DataTypes.STRING(14), allowNull: false },
      country: { type: DataTypes.CHAR(2), allowNull: false },
      state: { type: DataTypes.STRING(100), allowNull: false },
      city: { type: DataTypes.STRING(100), allowNull: false },
      streetAddress: { type: DataTypes.STRING(255), allowNull: false },
      website: { type: DataTypes.STRING(255), allowNull: true },
      logoFile: { type: DataTypes.STRING(41), allowNull: true },
      status: {
        type: DataTypes.ENUM('active', 'suspended'),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      tableName: 'organizations',
      indexes: [{ name: 'idx_organizations_owner_id', fields: ['owner_id'] }],
    },
  );

  Organization.associate = (models) => {
    Organization.belongsTo(models.User, {
      as: 'owner',
      foreignKey: 'ownerId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    Organization.hasMany(models.OrganizationMember, {
      as: 'memberships',
      foreignKey: 'organizationId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    Organization.hasMany(models.Role, {
      as: 'customRoles',
      foreignKey: 'organizationId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    Organization.hasMany(models.Session, {
      as: 'activeSessions',
      foreignKey: 'organizationId',
      onDelete: 'SET NULL',
      onUpdate: 'RESTRICT',
    });
    Organization.hasMany(models.Project, {
      as: 'projects',
      foreignKey: 'organizationId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return Organization;
}
