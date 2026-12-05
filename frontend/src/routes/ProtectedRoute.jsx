import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { OrganizationSuspended } from '../pages/auth/OrganizationSuspended/OrganizationSuspended.jsx';
import {
  selectExit,
  selectNextStep,
  selectOrganizationSuspended,
  selectUser,
} from '../slices/authSlice.js';
import { openStepPaths, startPath } from '../utils/startPath.js';

const isWithin = (pathname, path) => pathname === path || pathname.startsWith(`${path}/`);

/**
 * Pages for logged-in users. An unfinished onboarding step comes first, also when a 403 from the
 * API brought a new session. A suspended organization replaces every page with one screen
 * (DEC-013). For navigation only: the API enforces the real permissions.
 */
export function ProtectedRoute() {
  const user = useSelector(selectUser);
  const nextStep = useSelector(selectNextStep);
  const exit = useSelector(selectExit);
  const isSuspended = useSelector(selectOrganizationSuspended);
  const { pathname, search } = useLocation();
  if (user && isSuspended) return <OrganizationSuspended />;
  if (user) {
    const stepPaths = openStepPaths(nextStep);
    if (stepPaths.length > 0 && !stepPaths.some((path) => isWithin(pathname, path))) {
      return <Navigate to={startPath(nextStep)} replace />;
    }
    return <Outlet />;
  }
  // After logging out, the next person to log in should not land on this page.
  const state = exit === 'loggedOut' ? null : { from: pathname + search };
  return <Navigate to={ROUTE_PATHS.login} state={state} replace />;
}
