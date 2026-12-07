// Needed in every environment. The table this comes from:
// docs/modules/planning/README.md ("Roles and permissions").
const PERMISSIONS = ['planning.manage', 'planning.approve'];
const ROLES = ['Super Administrator', 'Administrator', 'Project Manager'];

async function idsOf(queryInterface, sql, replacements, transaction) {
  const [rows] = await queryInterface.sequelize.query(sql, { replacements, transaction });
  return rows.map(({ id }) => id);
}

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkInsert(
        'permissions',
        PERMISSIONS.map((name) => ({ name })),
        { transaction },
      );
      const permissionIds = await idsOf(
        queryInterface,
        'SELECT id FROM permissions WHERE name IN (:names)',
        { names: PERMISSIONS },
        transaction,
      );
      // Built-in roles only: a custom role could one day have the same name.
      const roleIds = await idsOf(
        queryInterface,
        'SELECT id FROM roles WHERE organization_id IS NULL AND name IN (:names)',
        { names: ROLES },
        transaction,
      );
      if (roleIds.length !== ROLES.length) {
        throw new Error('Run the built-in roles seeder first: a built-in role is missing');
      }
      await queryInterface.bulkInsert(
        'role_permissions',
        roleIds.flatMap((roleId) =>
          permissionIds.map((permissionId) => ({ role_id: roleId, permission_id: permissionId })),
        ),
        { transaction },
      );
    });
  },

  // fk_role_permissions_permissions is RESTRICT, so the grants go first, custom roles' included.
  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const permissionIds = await idsOf(
        queryInterface,
        'SELECT id FROM permissions WHERE name IN (:names)',
        { names: PERMISSIONS },
        transaction,
      );
      if (permissionIds.length === 0) return;
      await queryInterface.bulkDelete(
        'role_permissions',
        { permission_id: permissionIds },
        { transaction },
      );
      await queryInterface.bulkDelete('permissions', { name: PERMISSIONS }, { transaction });
    });
  },
};
