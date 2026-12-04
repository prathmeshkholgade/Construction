import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { selectUser } from '../slices/authSlice.js';

/** For navigation only: the API enforces the real permissions. Without roles, any user may enter. */
export function ProtectedRoute({ roles }) {
  const user = useSelector(selectUser);
  const location = useLocation();

  if (!user) return <Navigate to={ROUTE_PATHS.login} state={{ from: location }} replace />;
  if (roles && !roles.some((role) => user.roles?.includes(role))) {
    return <Navigate to={ROUTE_PATHS.home} replace />;
  }
  return <Outlet />;
}
