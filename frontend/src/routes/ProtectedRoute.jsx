import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router';
import { ROUTE_PATHS } from '../constants/routePaths.js';
import { selectUser } from '../slices/authSlice.js';

/** Pages for logged-in users. For navigation only: the API enforces the real permissions. */
export function ProtectedRoute() {
  return useSelector(selectUser) ? <Outlet /> : <Navigate to={ROUTE_PATHS.login} replace />;
}
