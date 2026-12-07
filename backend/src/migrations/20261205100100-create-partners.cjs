// Columns, checks and reasons: docs/modules/project/db.md ("partners")
// fk_partners_partner_contacts (the primary contact) is added with partner_contacts, the next migration.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'partners',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        organization_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        code_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        created_by_user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // NULL only inside the transaction that creates the partner and its first contact.
        primary_contact_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        name: { type: Sequelize.STRING(150), allowNull: false },
        type: {
          type: Sequelize.ENUM('contractor', 'subcontractor', 'consultant', 'supplier', 'other'),
          allowNull: false,
        },
        email: {
          type: 'VARCHAR(254) CHARACTER SET ascii COLLATE ascii_general_ci',
          allowNull: false,
        },
        phone_country: { type: 'CHAR(2) CHARACTER SET ascii COLLATE ascii_bin', allowNull: true },
        phone_number: {
          type: 'VARCHAR(14) CHARACTER SET ascii COLLATE ascii_bin',
          allowNull: true,
        },
        city: { type: Sequelize.STRING(100), allowNull: false },
        country: { type: 'CHAR(2) CHARACTER SET ascii COLLATE ascii_bin', allowNull: false },
        registered_address: { type: Sequelize.STRING(255), allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('partners', {
      name: 'uq_partners_organization_id_code_number',
      unique: true,
      fields: ['organization_id', 'code_number'],
    });
    await queryInterface.addIndex('partners', {
      name: 'uq_partners_organization_id_name',
      unique: true,
      fields: ['organization_id', 'name'],
    });
    await queryInterface.addIndex('partners', {
      name: 'uq_partners_id_organization_id',
      unique: true,
      fields: ['id', 'organization_id'],
    });
    await queryInterface.addIndex('partners', {
      name: 'idx_partners_primary_contact_id_id',
      fields: ['primary_contact_id', 'id'],
    });
    await queryInterface.addIndex('partners', {
      name: 'idx_partners_created_by_user_id',
      fields: ['created_by_user_id'],
    });
    await queryInterface.addConstraint('partners', {
      type: 'foreign key',
      name: 'fk_partners_organizations',
      fields: ['organization_id'],
      references: { table: 'organizations', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('partners', {
      type: 'foreign key',
      name: 'fk_partners_users',
      fields: ['created_by_user_id'],
      references: { table: 'users', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('partners', {
      type: 'check',
      name: 'chk_partners_phone',
      fields: ['phone_country', 'phone_number'],
      where: Sequelize.literal('(phone_country IS NULL) = (phone_number IS NULL)'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('partners');
  },
};
