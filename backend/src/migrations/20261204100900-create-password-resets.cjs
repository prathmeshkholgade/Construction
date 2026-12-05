// Columns and reasons: docs/modules/auth/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'password_resets',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        token_hash: { type: 'CHAR(64) CHARACTER SET ascii COLLATE ascii_bin', allowNull: false },
        expires_at: { type: Sequelize.DATE(3), allowNull: false },
        used_at: { type: Sequelize.DATE(3), allowNull: true },
        created_at: { type: Sequelize.DATE(3), allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('password_resets', {
      name: 'uq_password_resets_token_hash',
      unique: true,
      fields: ['token_hash'],
    });
    await queryInterface.addIndex('password_resets', {
      name: 'idx_password_resets_user_id',
      fields: ['user_id'],
    });
    await queryInterface.addConstraint('password_resets', {
      type: 'foreign key',
      name: 'fk_password_resets_users',
      fields: ['user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('password_resets');
  },
};
