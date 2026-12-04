import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router';
import { selectNextStep, selectUser } from '../slices/authSlice.js';
import { startPath } from '../utils/startPath.js';

/** Pages for visitors, such as log in. Logging in changes the user, so it also leads away from them. */
export function GuestRoute() {
  const user = useSelector(selectUser);
  const nextStep = useSelector(selectNextStep);
  return user ? <Navigate to={startPath(nextStep)} replace /> : <Outlet />;
}
