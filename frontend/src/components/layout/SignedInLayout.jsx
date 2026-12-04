import { Outlet } from 'react-router';
import { TopBar } from './TopBar.jsx';

/** Top bar with log out, around the onboarding and project pages. */
export function SignedInLayout() {
  return (
    <>
      <TopBar />
      <main>
        <Outlet />
      </main>
    </>
  );
}
