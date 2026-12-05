// Columns and reasons: docs/modules/auth/db.md ("Verification codes")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'email_verification_codes',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        email: {
          type: 'VARCHAR(254) CHARACTER SET ascii COLLATE ascii_general_ci',
          allowNull: false,
        },
        code_hash: { type: 'CHAR(64) CHARACTER SET ascii COLLATE ascii_bin', allowNull: false },
        failed_attempts: {
          type: Sequelize.TINYINT.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        expires_at: { type: Sequelize.DATE(3), allowNull: false },
        created_at: { type: Sequelize.DATE(3), allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('email_verification_codes', {
      name: 'idx_email_verification_codes_user_id',
      fields: ['user_id'],
    });
    await queryInterface.addIndex('email_verification_codes', {
      name: 'idx_email_verification_codes_email',
      fields: ['email'],
    });
    // The row outlives a replaced account, so signing up again does not reset the hourly limit.
    await queryInterface.addConstraint('email_verification_codes', {
      type: 'foreign key',
      name: 'fk_email_verification_codes_users',
      fields: ['user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('email_verification_codes', {
      type: 'check',
      name: 'chk_email_verification_codes_failed_attempts',
      fields: ['failed_attempts'],
      where: Sequelize.literal('failed_attempts <= 5'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('email_verification_codes');
  },
};
