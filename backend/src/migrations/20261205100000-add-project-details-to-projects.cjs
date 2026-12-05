// New project columns of the project module. The auth migration of `projects` is not edited.
// Columns and reasons: docs/modules/project/db.md ("projects")
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('projects', 'client_name', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'description',
    });
    await queryInterface.addColumn('projects', 'project_manager_name', {
      type: Sequelize.STRING(100),
      allowNull: true,
      after: 'client_name',
    });
    // NOT NULL with a default fills the projects that already exist.
    await queryInterface.addColumn('projects', 'execution_stage', {
      type: Sequelize.ENUM(
        'planning',
        'design_approvals',
        'site_mobilisation',
        'substructure_works',
        'superstructure_works',
        'mep_finishing_works',
        'testing_commissioning',
        'handover',
      ),
      allowNull: false,
      defaultValue: 'planning',
      after: 'project_manager_name',
    });
    // Highest gate number ever given in the project, so a deleted gate number is never reused.
    await queryInterface.addColumn('projects', 'last_gate_number', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      after: 'progress_percent',
    });
    // Target of fk_project_partners_projects (same-organization guard).
    await queryInterface.addIndex('projects', {
      name: 'uq_projects_id_organization_id',
      unique: true,
      fields: ['id', 'organization_id'],
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('projects', 'uq_projects_id_organization_id');
    await queryInterface.removeColumn('projects', 'last_gate_number');
    await queryInterface.removeColumn('projects', 'execution_stage');
    await queryInterface.removeColumn('projects', 'project_manager_name');
    await queryInterface.removeColumn('projects', 'client_name');
  },
};
