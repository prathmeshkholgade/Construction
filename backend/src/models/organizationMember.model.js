import { DataTypes } from 'sequelize';

export function defineOrganizationMember(sequelize) {
  const OrganizationMember = sequelize.define(
    'OrganizationMember',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      organizationId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      roleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // The role's organizationId, or 0 for a built-in role. The database checks it (db.md).
      roleScopeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      lastUsedAt: { type: DataTypes.DATE(3), allowNull: true },
    },
    {
      tableName: 'organization_members',
      indexes: [
        {
          name: 'uq_organization_members_user_id_organization_id',
          unique: true,
          fields: ['user_id', 'organization_id'],
        },
        { name: 'idx_organization_members_organization_id', fields: ['organization_id'] },
        {
          name: 'idx_organization_members_role_id_role_scope_id',
          fields: ['role_id', 'role_scope_id'],
        },
      ],
    },
  );

  OrganizationMember.associate = (models) => {
    OrganizationMember.belongsTo(models.User, {
      as: 'user',
      foreignKey: 'userId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    OrganizationMember.belongsTo(models.Organization, {
      as: 'organization',
      foreignKey: 'organizationId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    OrganizationMember.belongsTo(models.Role, {
      as: 'role',
      foreignKey: 'roleId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return OrganizationMember;
}
