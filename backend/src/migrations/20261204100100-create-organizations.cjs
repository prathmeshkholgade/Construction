// Columns and reasons: docs/modules/auth/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'organizations',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        owner_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        name: { type: Sequelize.STRING(150), allowNull: false },
        type: {
          type: Sequelize.ENUM(
            'company',
            'partnership',
            'sole_proprietorship',
            'government_body',
            'non_profit',
            'other',
          ),
          allowNull: false,
        },
        business_email: {
          type: 'VARCHAR(254) CHARACTER SET ascii COLLATE ascii_general_ci',
          allowNull: false,
        },
        contact_phone_country: {
          type: 'CHAR(2) CHARACTER SET ascii COLLATE ascii_bin',
          allowNull: false,
        },
        contact_phone_number: {
          type: 'VARCHAR(14) CHARACTER SET ascii COLLATE ascii_bin',
          allowNull: false,
        },
        country: { type: 'CHAR(2) CHARACTER SET ascii COLLATE ascii_bin', allowNull: false },
        state: { type: Sequelize.STRING(100), allowNull: false },
        city: { type: Sequelize.STRING(100), allowNull: false },
        street_address: { type: Sequelize.STRING(255), allowNull: false },
        website: { type: Sequelize.STRING(255), allowNull: true },
        logo_file: { type: 'VARCHAR(41) CHARACTER SET ascii COLLATE ascii_bin', allowNull: true },
        status: {
          type: Sequelize.ENUM('active', 'suspended'),
          allowNull: false,
          defaultValue: 'active',
        },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('organizations', {
      name: 'idx_organizations_owner_id',
      fields: ['owner_id'],
    });
    await queryInterface.addConstraint('organizations', {
      type: 'foreign key',
      name: 'fk_organizations_users',
      fields: ['owner_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('organizations');
  },
};
