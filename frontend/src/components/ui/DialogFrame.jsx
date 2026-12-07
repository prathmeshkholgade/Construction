import { useEffect, useRef } from 'react';

/**
 * The browser's modal dialog shared by Dialog and ConfirmDialog. Render it only while it is open:
 * the browser keeps the focus inside, and Escape calls onCancel unless isBusy.
 */
export function DialogFrame({ className, isBusy = false, onCancel, children, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`m-auto bg-surface text-text backdrop:bg-text/40 ${className}`}
      onCancel={(event) => {
        event.preventDefault(); // the parent decides when it closes
        if (!isBusy) onCancel();
      }}
      {...props}
    >
      {children}
    </dialog>
  );
}
