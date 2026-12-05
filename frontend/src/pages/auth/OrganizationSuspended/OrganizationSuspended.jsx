import { ERROR_CODES } from '@construction/shared';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { TopBar } from '../../../components/layout/TopBar.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { useImageUrl } from '../../../hooks/useImageUrl.js';
import { logout, selectUser } from '../../../slices/authSlice.js';

/**
 * Shown instead of every page once the API said that the active organization is suspended
 * (DEC-013). There is no organization switcher yet, so the only way on is to log out.
 */
export function OrganizationSuspended() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const photoUrl = useImageUrl(user?.photoPath);
  const [state, setState] = useState({ isLoading: false, error: null });

  const logOut = async () => {
    setState({ isLoading: true, error: null });
    const result = await dispatch(logout());
    if (logout.rejected.match(result)) {
      setState({ isLoading: false, error: result.payload.message });
    }
  };

  return (
    <>
      <TopBar photoUrl={photoUrl} />
      <main className="flex justify-center px-4 py-16 sm:px-6">
        <section
          className="flex w-full max-w-[480px] flex-col items-center gap-4 rounded-card bg-surface p-6 text-center"
          aria-labelledby="suspended-title"
        >
          <h1 className="text-title font-bold text-text" id="suspended-title">
            Organization suspended
          </h1>
          <p className="text-body text-text-muted">{ERROR_CODES.ORGANIZATION_SUSPENDED.message}</p>
          {state.error && <Alert>{state.error}</Alert>}
          <Button isLoading={state.isLoading} onClick={logOut}>
            Log out
          </Button>
        </section>
      </main>
    </>
  );
}
