import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { selectExit, selectUser } from '../slices/authSlice.js';

/** Pages for logged-in users. For navigation only: the API enforces the real permissions. */
export function ProtectedRoute() {
  const user = useSelector(selectUser);
  const exit = useSelector(selectExit);
  const { pathname, search } = useLocation();
  if (user) return <Outlet />;
  // After logging out, the next person to log in should not land on this page.
  const state = exit === 'loggedOut' ? null : { from: pathname + search };
  return <Navigate to={ROUTE_PATHS.login} state={state} replace />;
}
