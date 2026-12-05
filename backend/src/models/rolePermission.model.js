import { DataTypes } from 'sequelize';

// Associations are on Role and Permission.
export function defineRolePermission(sequelize) {
  return sequelize.define(
    'RolePermission',
    {
      roleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, primaryKey: true },
      permissionId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, primaryKey: true },
    },
    {
      tableName: 'role_permissions',
      timestamps: false,
      indexes: [{ name: 'idx_role_permissions_permission_id', fields: ['permission_id'] }],
    },
  );
}
