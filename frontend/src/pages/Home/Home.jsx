import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '../../components/ui/Button.jsx';
import { REQUEST_STATUS } from '../../constants/requestStatus.js';
import { fetchHealth, selectHealth } from '../../slices/healthSlice.js';

export function Home() {
  const dispatch = useDispatch();
  const { status, error } = useSelector(selectHealth);

  useEffect(() => {
    dispatch(fetchHealth());
  }, [dispatch]);

  return (
    <>
      <h1 className="text-2xl font-bold">Construction</h1>
      {status === REQUEST_STATUS.succeeded && <p role="status">API connected</p>}
      {status === REQUEST_STATUS.failed && (
        <>
          <p role="alert">{error.message}</p>
          <Button onClick={() => dispatch(fetchHealth())}>Try again</Button>
        </>
      )}
      {[REQUEST_STATUS.idle, REQUEST_STATUS.loading].includes(status) && (
        <p role="status">Checking the API…</p>
      )}
    </>
  );
}
