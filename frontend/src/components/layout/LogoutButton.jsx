import { useState } from 'react';
import { useDispatch } from 'react-redux';
import closeIcon from '../../assets/icons/close.svg';
import signOutIcon from '../../assets/icons/sign-out.svg';
import { logout } from '../../slices/authSlice.js';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';

const CLOSED = { isOpen: false, isLoading: false, error: null };

const LOOKS = {
  /** The "X" of the top bar. */
  close: { icon: closeIcon, button: 'size-8 rounded-full hover:bg-secondary' },
  /** The sign-out icon at the bottom of the dashboard sidebar. */
  signOut: { icon: signOutIcon, button: 'size-7 rounded-md hover:bg-control-soft' },
};

/** Log out for logged-in users. Asks first. */
export function LogoutButton({ look = 'close' }) {
  const { icon, button } = LOOKS[look];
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
      <button
        type="button"
        className={`flex shrink-0 cursor-pointer items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-primary ${button}`}
        aria-label="Log out"
        onClick={() => setDialog({ ...CLOSED, isOpen: true })}
      >
        <img src={icon} alt="" />
      </button>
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
