import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { selectExit, selectNextStep, selectUser } from '../slices/authSlice.js';
import { openStepPaths, startPath } from '../utils/startPath.js';

const isWithin = (pathname, path) => pathname === path || pathname.startsWith(`${path}/`);

/**
 * Pages for logged-in users. An unfinished onboarding step comes first, also when a 403 from the
 * API brought a new session. For navigation only: the API enforces the real permissions.
 */
export function ProtectedRoute() {
  const user = useSelector(selectUser);
  const nextStep = useSelector(selectNextStep);
  const exit = useSelector(selectExit);
  const { pathname, search } = useLocation();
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
