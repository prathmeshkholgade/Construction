import { useSelector } from 'react-redux';
import { selectHasPermission } from '../slices/authSlice.js';

/**
 * True when the role in the active organization has this permission (a name from PERMISSIONS).
 * Only to show or hide parts of a page: the API checks every request again.
 */
export function usePermission(permission) {
  return useSelector(selectHasPermission(permission));
}
