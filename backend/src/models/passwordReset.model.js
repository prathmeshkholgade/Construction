import { DataTypes } from 'sequelize';

export function definePasswordReset(sequelize) {
  const PasswordReset = sequelize.define(
    'PasswordReset',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      tokenHash: { type: DataTypes.CHAR(64), allowNull: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      usedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    {
      tableName: 'password_resets',
      updatedAt: false,
      indexes: [
        { name: 'uq_password_resets_token_hash', unique: true, fields: ['token_hash'] },
        { name: 'idx_password_resets_user_id', fields: ['user_id'] },
      ],
    },
  );

  PasswordReset.associate = (models) => {
    PasswordReset.belongsTo(models.User, {
      as: 'user',
      foreignKey: 'userId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
  };

  return PasswordReset;
}
