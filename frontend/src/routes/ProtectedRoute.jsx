import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { selectExit, selectNextStep, selectUser } from '../slices/authSlice.js';
import { startPath } from '../utils/startPath.js';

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
    const stepPath = nextStep && startPath(nextStep);
    if (stepPath && !isWithin(pathname, stepPath)) return <Navigate to={stepPath} replace />;
    return <Outlet />;
  }
  // After logging out, the next person to log in should not land on this page.
  const state = exit === 'loggedOut' ? null : { from: pathname + search };
  return <Navigate to={ROUTE_PATHS.login} state={state} replace />;
}
