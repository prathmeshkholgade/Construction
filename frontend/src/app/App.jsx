import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { REQUEST_STATUS } from '../constants/requestStatus.js';
import { AppRoutes } from '../routes/AppRoutes.jsx';
import { restoreSession, selectStartup } from '../slices/authSlice.js';

/** Shows the pages only when it is known who the user is, so the login page never flashes. */
export function App() {
  const dispatch = useDispatch();
  const { status, error } = useSelector(selectStartup);
  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  if (status === REQUEST_STATUS.succeeded) return <AppRoutes />;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4">
      <Logo />
      {status === REQUEST_STATUS.failed ? (
        <div className="flex w-full max-w-sm flex-col items-center gap-4">
          <Alert>{error.message}</Alert>
          <Button onClick={() => dispatch(restoreSession())}>Try again</Button>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-body text-text-muted" role="status">
          <Spinner />
          Loading…
        </p>
      )}
    </main>
  );
}
