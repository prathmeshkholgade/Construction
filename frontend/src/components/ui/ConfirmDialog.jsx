import { useEffect, useId, useRef } from 'react';
import { Alert } from './Alert.jsx';
import { Button } from './Button.jsx';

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
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card bg-surface p-6 text-text backdrop:bg-text/40"
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onCancel={(event) => {
        event.preventDefault(); // the parent decides when it closes
        if (!isLoading) onCancel();
      }}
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
    </dialog>
  );
}
