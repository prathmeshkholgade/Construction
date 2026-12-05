import { usePermission } from '../../hooks/usePermission.js';

/** Shows its children only with the permission, else the fallback. UX only: the API checks again. */
export function Can({ permission, fallback = null, children }) {
  return usePermission(permission) ? children : fallback;
}
