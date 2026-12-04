// Needed in every environment: an organization cannot be created without its role.
// The table this comes from: docs/modules/auth/db.md ("Permissions and roles for the seeder").
const PERMISSIONS = [
  'projects.view',
  'projects.create',
  'projects.edit',
  'members.view',
  'members.manage',
  'super_administrators.manage',
  'organization.transfer_ownership',
];

const ROLES = {
  'Super Administrator': PERMISSIONS,
  Administrator: [
    'projects.view',
    'projects.create',
    'projects.edit',
    'members.view',
    'members.manage',
  ],
  'Project Manager': ['projects.view', 'projects.create', 'projects.edit', 'members.view'],
  Member: ['projects.view'],
};

async function idsByName(queryInterface, table, where, transaction) {
  const [rows] = await queryInterface.sequelize.query(`SELECT id, name FROM ${table} ${where}`, {
    transaction,
  });
  return Object.fromEntries(rows.map(({ id, name }) => [name, id]));
}

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const now = new Date();
      await queryInterface.bulkInsert(
        'permissions',
        PERMISSIONS.map((name) => ({ name })),
        { transaction },
      );
      await queryInterface.bulkInsert(
        'roles',
        Object.keys(ROLES).map((name) => ({ name, created_at: now, updated_at: now })),
        { transaction },
      );

      const permissionIds = await idsByName(queryInterface, 'permissions', '', transaction);
      const roleIds = await idsByName(
        queryInterface,
        'roles',
        'WHERE organization_id IS NULL',
        transaction,
      );
      await queryInterface.bulkInsert(
        'role_permissions',
        Object.entries(ROLES).flatMap(([role, permissions]) =>
          permissions.map((permission) => ({
            role_id: roleIds[role],
            permission_id: permissionIds[permission],
          })),
        ),
        { transaction },
      );
    });
  },

  // Refused by the foreign keys while a member holds one of these roles.
  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkDelete(
        'roles',
        { organization_id: null, name: Object.keys(ROLES) },
        { transaction },
      );
      await queryInterface.bulkDelete('permissions', { name: PERMISSIONS }, { transaction });
    });
  },
};
