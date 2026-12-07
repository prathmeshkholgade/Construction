// Columns, checks and reasons: docs/modules/project/db.md ("partner_contacts", "Exactly one primary contact")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'partner_contacts',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        partner_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        full_name: { type: Sequelize.STRING(100), allowNull: false },
        email: {
          type: 'VARCHAR(254) CHARACTER SET ascii COLLATE ascii_general_ci',
          allowNull: false,
        },
        phone_country: { type: 'CHAR(2) CHARACTER SET ascii COLLATE ascii_bin', allowNull: true },
        phone_number: {
          type: 'VARCHAR(14) CHARACTER SET ascii COLLATE ascii_bin',
          allowNull: true,
        },
        designation: { type: Sequelize.STRING(100), allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('partner_contacts', {
      name: 'uq_partner_contacts_partner_id_email',
      unique: true,
      fields: ['partner_id', 'email'],
    });
    // Target of the composite keys from partners (primary contact) and assigned_people.
    await queryInterface.addIndex('partner_contacts', {
      name: 'uq_partner_contacts_id_partner_id',
      unique: true,
      fields: ['id', 'partner_id'],
    });
    await queryInterface.addConstraint('partner_contacts', {
      type: 'foreign key',
      name: 'fk_partner_contacts_partners',
      fields: ['partner_id'],
      references: { table: 'partners', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('partner_contacts', {
      type: 'check',
      name: 'chk_partner_contacts_phone',
      fields: ['phone_country', 'phone_number'],
      where: Sequelize.literal('(phone_country IS NULL) = (phone_number IS NULL)'),
    });
    // The primary contact must be a contact of the same partner. NULL is not checked, which lets
    // the creating transaction insert the partner before its first contact.
    await queryInterface.addConstraint('partners', {
      type: 'foreign key',
      name: 'fk_partners_partner_contacts',
      fields: ['primary_contact_id', 'id'],
      references: { table: 'partner_contacts', fields: ['id', 'partner_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('partners', 'fk_partners_partner_contacts');
    await queryInterface.dropTable('partner_contacts');
  },
};
