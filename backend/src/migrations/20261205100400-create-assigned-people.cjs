// Columns and reasons: docs/modules/project/db.md ("assigned_people", "Same organization, same partner")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'assigned_people',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        project_partner_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Copy of the project partner's partner: both keys below force the contact to be of it.
        partner_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        partner_contact_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Optional only when the primary contact is assigned with a new project partner.
        project_role: { type: Sequelize.STRING(100), allowNull: true },
        status: {
          type: Sequelize.ENUM('active', 'inactive'),
          allowNull: false,
          defaultValue: 'active',
        },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('assigned_people', {
      name: 'uq_assigned_people_project_partner_id_partner_contact_id',
      unique: true,
      fields: ['project_partner_id', 'partner_contact_id'],
    });
    await queryInterface.addIndex('assigned_people', {
      name: 'idx_assigned_people_project_partner_id_partner_id',
      fields: ['project_partner_id', 'partner_id'],
    });
    await queryInterface.addIndex('assigned_people', {
      name: 'idx_assigned_people_partner_contact_id_partner_id',
      fields: ['partner_contact_id', 'partner_id'],
    });
    await queryInterface.addConstraint('assigned_people', {
      type: 'foreign key',
      name: 'fk_assigned_people_project_partners',
      fields: ['project_partner_id', 'partner_id'],
      references: { table: 'project_partners', fields: ['id', 'partner_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('assigned_people', {
      type: 'foreign key',
      name: 'fk_assigned_people_partner_contacts',
      fields: ['partner_contact_id', 'partner_id'],
      references: { table: 'partner_contacts', fields: ['id', 'partner_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('assigned_people');
  },
};
