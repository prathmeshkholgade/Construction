import { QueryTypes } from 'sequelize';
import { sequelize } from '../../models/index.js';

// One row per membership of the user. Only the membership in the token's organization brings
// its role's permissions (db.md, "Permission check on each request").
const MEMBERSHIPS_SQL = `
SELECT m.organization_id AS organizationId, o.status, p.name AS permission
FROM organization_members m
JOIN organizations o ON o.id = m.organization_id
LEFT JOIN role_permissions rp ON rp.role_id = m.role_id AND m.organization_id = :organizationId
LEFT JOIN permissions p ON p.id = rp.permission_id
WHERE m.user_id = :userId`;

/**
 * In one query: the status of each organization the user belongs to, and the permission names of
 * the membership in `organizationId` (null when the token has none).
 * Returns [{ organizationId, status, permissions }].
 */
export async function findMembershipsForCheck(userId, organizationId) {
  const rows = await sequelize.query(MEMBERSHIPS_SQL, {
    replacements: { userId, organizationId },
    type: QueryTypes.SELECT,
  });
  const memberships = new Map();
  for (const row of rows) {
    if (!memberships.has(row.organizationId)) {
      memberships.set(row.organizationId, {
        organizationId: row.organizationId,
        status: row.status,
        permissions: [],
      });
    }
    if (row.permission) memberships.get(row.organizationId).permissions.push(row.permission);
  }
  return [...memberships.values()];
}
