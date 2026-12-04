import { Link } from 'react-router';
import { ROUTE_PATHS } from '../../constants/routePaths.js';

export function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link className="text-primary underline" to={ROUTE_PATHS.home}>
        Go to the home page
      </Link>
    </>
  );
}
