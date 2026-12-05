import { Alert } from './Alert.jsx';
import { Button } from './Button.jsx';

/** "Could not load" for a page whose data did not arrive, with "Try again". */
export function LoadFailed({ message, onRetry }) {
  return (
    <div className="flex w-full flex-col items-center gap-4 rounded-card bg-surface p-6">
      <Alert>
        <span className="font-semibold">Could not load. </span>
        {message}
      </Alert>
      <Button variant="secondary" size="small" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
