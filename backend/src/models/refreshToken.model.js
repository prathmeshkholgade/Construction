import { DataTypes } from 'sequelize';

export function defineRefreshToken(sequelize) {
  const RefreshToken = sequelize.define(
    'RefreshToken',
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      sessionId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      tokenHash: { type: DataTypes.CHAR(64), allowNull: false },
      replacedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    {
      tableName: 'refresh_tokens',
      updatedAt: false,
      indexes: [
        { name: 'uq_refresh_tokens_token_hash', unique: true, fields: ['token_hash'] },
        { name: 'idx_refresh_tokens_session_id', fields: ['session_id'] },
      ],
    },
  );

  RefreshToken.associate = (models) => {
    RefreshToken.belongsTo(models.Session, {
      as: 'session',
      foreignKey: 'sessionId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
  };

  return RefreshToken;
}
