// Columns and reasons: docs/modules/auth/db.md ("Sessions and refresh tokens")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'refresh_tokens',
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        session_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        token_hash: { type: 'CHAR(64) CHARACTER SET ascii COLLATE ascii_bin', allowNull: false },
        replaced_at: { type: Sequelize.DATE(3), allowNull: true },
        created_at: { type: Sequelize.DATE(3), allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('refresh_tokens', {
      name: 'uq_refresh_tokens_token_hash',
      unique: true,
      fields: ['token_hash'],
    });
    await queryInterface.addIndex('refresh_tokens', {
      name: 'idx_refresh_tokens_session_id',
      fields: ['session_id'],
    });
    await queryInterface.addConstraint('refresh_tokens', {
      type: 'foreign key',
      name: 'fk_refresh_tokens_sessions',
      fields: ['session_id'],
      references: { table: 'sessions', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('refresh_tokens');
  },
};
