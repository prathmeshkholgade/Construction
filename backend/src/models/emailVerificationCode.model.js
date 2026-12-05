import { LIMITS } from '@construction/shared';
import { DataTypes } from 'sequelize';

export function defineEmailVerificationCode(sequelize) {
  const EmailVerificationCode = sequelize.define(
    'EmailVerificationCode',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      // Null once the unverified account was replaced.
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      email: { type: DataTypes.STRING(LIMITS.email), allowNull: false },
      codeHash: { type: DataTypes.CHAR(64), allowNull: false },
      failedAttempts: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    {
      tableName: 'email_verification_codes',
      updatedAt: false,
      indexes: [
        { name: 'idx_email_verification_codes_user_id', fields: ['user_id'] },
        { name: 'idx_email_verification_codes_email', fields: ['email'] },
      ],
    },
  );

  EmailVerificationCode.associate = (models) => {
    EmailVerificationCode.belongsTo(models.User, {
      as: 'user',
      foreignKey: 'userId',
      onDelete: 'SET NULL',
      onUpdate: 'RESTRICT',
    });
  };

  return EmailVerificationCode;
}
