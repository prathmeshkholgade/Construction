import { useId } from 'react';
import { Alert } from './Alert.jsx';
import { Button } from './Button.jsx';
import { DialogFrame } from './DialogFrame.jsx';

/** Render it only while it is open. The browser keeps the focus inside, and Escape cancels. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  isLoading = false,
  error,
  onConfirm,
  onCancel,
}) {
  const id = useId();

  return (
    <DialogFrame
      className="w-[calc(100%-2rem)] max-w-sm rounded-card p-6"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      isBusy={isLoading}
      onCancel={onCancel}
    >
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-bold" id={`${id}-title`}>
          {title}
        </h2>
        <p className="text-body text-text-muted" id={`${id}-text`}>
          {children}
        </p>
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" size="small" disabled={isLoading} onClick={onCancel}>
            Cancel
          </Button>
          <Button size="small" isLoading={isLoading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </DialogFrame>
  );
}
