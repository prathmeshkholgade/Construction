import { DataTypes } from 'sequelize';

export function defineSession(sequelize) {
  const Session = sequelize.define(
    'Session',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      organizationId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      rememberDevice: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      endedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    {
      tableName: 'sessions',
      updatedAt: false,
      indexes: [
        { name: 'idx_sessions_user_id', fields: ['user_id'] },
        { name: 'idx_sessions_organization_id', fields: ['organization_id'] },
      ],
    },
  );

  Session.associate = (models) => {
    Session.belongsTo(models.User, {
      as: 'user',
      foreignKey: 'userId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    Session.belongsTo(models.Organization, {
      as: 'activeOrganization',
      foreignKey: 'organizationId',
      onDelete: 'SET NULL',
      onUpdate: 'RESTRICT',
    });
    Session.hasMany(models.RefreshToken, {
      as: 'refreshTokens',
      foreignKey: 'sessionId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
  };

  return Session;
}
