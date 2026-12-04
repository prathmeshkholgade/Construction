import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet } from 'react-router';
import { logout } from '../../slices/authSlice.js';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';
import { TopBar } from './TopBar.jsx';

const CLOSED = { isOpen: false, isLoading: false, error: null };

/** Top bar with log out, around the onboarding and project pages. */
export function SignedInLayout() {
  const dispatch = useDispatch();
  const [dialog, setDialog] = useState(CLOSED);

  const confirmLogout = async () => {
    setDialog({ isOpen: true, isLoading: true, error: null });
    const result = await dispatch(logout());
    // When it works, the user is gone from the store and the route shows the login page.
    if (logout.rejected.match(result)) {
      setDialog({ isOpen: true, isLoading: false, error: result.payload.message });
    }
  };

  return (
    <>
      <TopBar onLogout={() => setDialog({ ...CLOSED, isOpen: true })} />
      <main>
        <Outlet />
      </main>
      {dialog.isOpen && (
        <ConfirmDialog
          title="Log out?"
          confirmLabel="Log out"
          isLoading={dialog.isLoading}
          error={dialog.error}
          onConfirm={confirmLogout}
          onCancel={() => setDialog(CLOSED)}
        >
          You will need your email and password to sign in again.
        </ConfirmDialog>
      )}
    </>
  );
}
