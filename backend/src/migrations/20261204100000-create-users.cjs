// Columns, checks and reasons: docs/modules/auth/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'users',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        email: {
          type: 'VARCHAR(254) CHARACTER SET ascii COLLATE ascii_general_ci',
          allowNull: false,
        },
        password_hash: { type: 'CHAR(60) CHARACTER SET ascii COLLATE ascii_bin', allowNull: true },
        first_name: { type: Sequelize.STRING(100), allowNull: false },
        last_name: { type: Sequelize.STRING(100), allowNull: true },
        display_name: { type: Sequelize.STRING(100), allowNull: true },
        phone_country: { type: 'CHAR(2) CHARACTER SET ascii COLLATE ascii_bin', allowNull: true },
        phone_number: {
          type: 'VARCHAR(14) CHARACTER SET ascii COLLATE ascii_bin',
          allowNull: true,
        },
        job_title: { type: Sequelize.STRING(100), allowNull: true },
        department: {
          type: Sequelize.ENUM(
            'operations',
            'management',
            'engineering',
            'planning',
            'procurement',
            'finance',
            'quality_safety',
            'human_resources',
            'administration',
            'other',
          ),
          allowNull: true,
        },
        photo_file: { type: 'VARCHAR(41) CHARACTER SET ascii COLLATE ascii_bin', allowNull: true },
        status: {
          type: Sequelize.ENUM('active', 'blocked'),
          allowNull: false,
          defaultValue: 'active',
        },
        email_verified_at: { type: Sequelize.DATE, allowNull: true },
        profile_completed_at: { type: Sequelize.DATE, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('users', {
      name: 'uq_users_email',
      unique: true,
      fields: ['email'],
    });
    await queryInterface.addConstraint('users', {
      type: 'check',
      name: 'chk_users_phone',
      fields: ['phone_country', 'phone_number'],
      where: Sequelize.literal('(phone_country IS NULL) = (phone_number IS NULL)'),
    });
    await queryInterface.addConstraint('users', {
      type: 'check',
      name: 'chk_users_profile',
      fields: ['profile_completed_at', 'last_name', 'phone_number'],
      where: Sequelize.literal(
        'profile_completed_at IS NULL OR (last_name IS NOT NULL AND phone_number IS NOT NULL)',
      ),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};
