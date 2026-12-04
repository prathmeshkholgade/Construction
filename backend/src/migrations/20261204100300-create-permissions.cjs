// Columns and reasons: docs/modules/auth/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'permissions',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        name: { type: Sequelize.STRING(50), allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('permissions', {
      name: 'uq_permissions_name',
      unique: true,
      fields: ['name'],
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('permissions');
  },
};
