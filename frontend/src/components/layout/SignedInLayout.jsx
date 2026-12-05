import { useSelector } from 'react-redux';
import { Outlet } from 'react-router';
import { useImageUrl } from '../../hooks/useImageUrl.js';
import { selectUser } from '../../slices/authSlice.js';
import { TopBar } from './TopBar.jsx';

/** Top bar with the user's photo and log out, around the onboarding and project pages. */
export function SignedInLayout() {
  const user = useSelector(selectUser);
  const photoUrl = useImageUrl(user?.photoPath);
  return (
    <>
      <TopBar photoUrl={photoUrl} />
      <main>
        <Outlet />
      </main>
    </>
  );
}
