// Columns and reasons: docs/modules/project/db.md ("project_partners", "Same organization, same partner")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'project_partners',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        // Copy of the organization of the project and of the partner: both keys below force it.
        organization_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        partner_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        partner_role: {
          type: Sequelize.ENUM(
            'main_contractor',
            'subcontractor',
            'architect',
            'structural_consultant',
            'mep_consultant',
            'project_management_consultant',
            'quantity_surveyor',
            'supplier',
            'other',
          ),
          allowNull: false,
        },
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
    await queryInterface.addIndex('project_partners', {
      name: 'uq_project_partners_project_id_partner_id',
      unique: true,
      fields: ['project_id', 'partner_id'],
    });
    await queryInterface.addIndex('project_partners', {
      name: 'idx_project_partners_project_id_organization_id',
      fields: ['project_id', 'organization_id'],
    });
    await queryInterface.addIndex('project_partners', {
      name: 'idx_project_partners_partner_id_organization_id',
      fields: ['partner_id', 'organization_id'],
    });
    // Target of fk_assigned_people_project_partners.
    await queryInterface.addIndex('project_partners', {
      name: 'uq_project_partners_id_partner_id',
      unique: true,
      fields: ['id', 'partner_id'],
    });
    await queryInterface.addConstraint('project_partners', {
      type: 'foreign key',
      name: 'fk_project_partners_projects',
      fields: ['project_id', 'organization_id'],
      references: { table: 'projects', fields: ['id', 'organization_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('project_partners', {
      type: 'foreign key',
      name: 'fk_project_partners_partners',
      fields: ['partner_id', 'organization_id'],
      references: { table: 'partners', fields: ['id', 'organization_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('project_partners');
  },
};
