import { DEPARTMENTS, LIMITS, USER_STATUSES, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

export function defineUser(sequelize) {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      email: { type: DataTypes.STRING(LIMITS.email), allowNull: false },
      passwordHash: { type: DataTypes.CHAR(60), allowNull: true },
      firstName: { type: DataTypes.STRING(LIMITS.user.firstName), allowNull: false },
      lastName: { type: DataTypes.STRING(LIMITS.user.lastName), allowNull: true },
      displayName: { type: DataTypes.STRING(LIMITS.user.displayName), allowNull: true },
      phoneCountry: { type: DataTypes.CHAR(2), allowNull: true },
      phoneNumber: { type: DataTypes.STRING(LIMITS.phone.max), allowNull: true },
      jobTitle: { type: DataTypes.STRING(LIMITS.user.jobTitle), allowNull: true },
      department: {
        type: DataTypes.ENUM(...valuesOf(DEPARTMENTS)),
        allowNull: true,
      },
      photoFile: { type: DataTypes.STRING(41), allowNull: true },
      status: {
        type: DataTypes.ENUM(...valuesOf(USER_STATUSES)),
        allowNull: false,
        defaultValue: 'active',
      },
      emailVerifiedAt: { type: DataTypes.DATE, allowNull: true },
      profileCompletedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
      tableName: 'users',
      indexes: [{ name: 'uq_users_email', unique: true, fields: ['email'] }],
    },
  );

  User.associate = (models) => {
    User.hasMany(models.Session, {
      as: 'sessions',
      foreignKey: 'userId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    User.hasMany(models.EmailVerificationCode, {
      as: 'emailVerificationCodes',
      foreignKey: 'userId',
      onDelete: 'SET NULL',
      onUpdate: 'RESTRICT',
    });
    User.hasMany(models.PasswordReset, {
      as: 'passwordResets',
      foreignKey: 'userId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    User.hasMany(models.Organization, {
      as: 'ownedOrganizations',
      foreignKey: 'ownerId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    User.hasMany(models.OrganizationMember, {
      as: 'memberships',
      foreignKey: 'userId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    User.hasMany(models.Project, {
      as: 'createdProjects',
      foreignKey: 'createdByUserId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return User;
}
