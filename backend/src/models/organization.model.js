import { LIMITS, ORGANIZATION_STATUSES, ORGANIZATION_TYPES, valuesOf } from '@construction/shared';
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
      name: { type: DataTypes.STRING(LIMITS.organization.name), allowNull: false },
      type: {
        type: DataTypes.ENUM(...valuesOf(ORGANIZATION_TYPES)),
        allowNull: false,
      },
      businessEmail: { type: DataTypes.STRING(LIMITS.email), allowNull: false },
      contactPhoneCountry: { type: DataTypes.CHAR(2), allowNull: false },
      contactPhoneNumber: { type: DataTypes.STRING(LIMITS.phone.max), allowNull: false },
      country: { type: DataTypes.CHAR(2), allowNull: false },
      state: { type: DataTypes.STRING(LIMITS.organization.state), allowNull: false },
      city: { type: DataTypes.STRING(LIMITS.organization.city), allowNull: false },
      streetAddress: {
        type: DataTypes.STRING(LIMITS.organization.streetAddress),
        allowNull: false,
      },
      website: { type: DataTypes.STRING(LIMITS.organization.website), allowNull: true },
      logoFile: { type: DataTypes.STRING(41), allowNull: true },
      status: {
        type: DataTypes.ENUM(...valuesOf(ORGANIZATION_STATUSES)),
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
