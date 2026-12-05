import { LIMITS } from '@construction/shared';
import { DataTypes } from 'sequelize';

export function definePermission(sequelize) {
  const Permission = sequelize.define(
    'Permission',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      name: { type: DataTypes.STRING(LIMITS.permission.name), allowNull: false },
    },
    {
      tableName: 'permissions',
      timestamps: false,
      indexes: [{ name: 'uq_permissions_name', unique: true, fields: ['name'] }],
    },
  );

  Permission.associate = (models) => {
    Permission.belongsToMany(models.Role, {
      as: 'roles',
      through: models.RolePermission,
      foreignKey: 'permissionId',
      otherKey: 'roleId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return Permission;
}
