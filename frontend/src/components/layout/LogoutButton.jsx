import { useState } from 'react';
import { useDispatch } from 'react-redux';
import closeIcon from '../../assets/icons/close.svg';
import { logout } from '../../slices/authSlice.js';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';

const CLOSED = { isOpen: false, isLoading: false, error: null };

/** The "X" of the pages for logged-in users. Asks first. */
export function LogoutButton() {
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
        className="flex size-8 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary"
        aria-label="Log out"
        onClick={() => setDialog({ ...CLOSED, isOpen: true })}
      >
        <img src={closeIcon} alt="" />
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
