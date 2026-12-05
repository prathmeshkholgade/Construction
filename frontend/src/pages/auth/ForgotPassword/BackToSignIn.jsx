import { Link } from 'react-router';
import arrowIcon from '../../../assets/icons/arrow-left.svg';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';

/** The way back to the login page, below the forms of the password reset. */
export function BackToSignIn() {
  return (
    <Link
      className="flex items-center justify-center gap-2 self-center rounded-sm font-ui text-caption font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
      to={ROUTE_PATHS.login}
    >
      <img src={arrowIcon} alt="" />
      Back to Sign In
    </Link>
  );
}
