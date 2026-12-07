import { useId } from 'react';
import closeIcon from '../../assets/icons/dialog-close.svg';
import { Alert } from './Alert.jsx';
import { Button } from './Button.jsx';
import { DialogFrame } from './DialogFrame.jsx';

const SIZES = {
  small: 'max-w-dialog-sm',
  medium: 'max-w-dialog',
  large: 'max-w-dialog-lg',
  wide: 'max-w-dialog-xl',
};

function CloseButton({ className, disabled, onClick }) {
  return (
    <button
      type="button"
      className={`flex shrink-0 cursor-pointer items-center justify-center outline-none hover:bg-control-soft focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      aria-label="Close"
      disabled={disabled}
      onClick={onClick}
    >
      <img src={closeIcon} alt="" />
    </button>
  );
}

/**
 * The dialog of Figma ("Add Milestone", "Add Level", "Delete Structure?"). Render it only while
 * it is open: the browser keeps the focus inside, and Escape or the X calls onCancel (not while
 * isLoading).
 *
 * - tone "primary": a header with a line under it, the body, and a footer with Cancel and the
 *   confirm button. tone "danger": the compact delete layout with `icon` next to the title.
 * - Without confirmLabel there is no footer (for example a "done" message).
 * - formId: the confirm button submits the form with that id inside the body, so Enter works and
 *   react-hook-form validates first. Otherwise it calls onConfirm.
 * - error: a message about the whole action (an API error), shown above the footer.
 */
export function Dialog({
  title,
  description,
  children,
  size = 'medium',
  tone = 'primary',
  icon,
  confirmLabel,
  confirmIcon,
  cancelLabel = 'Cancel',
  formId,
  isLoading = false,
  isConfirmDisabled = false,
  error,
  onConfirm,
  onCancel,
}) {
  const id = useId();
  const isDanger = tone === 'danger';

  const confirmButton = confirmLabel && (
    <Button
      variant={isDanger ? 'danger' : 'primary'}
      size={isDanger ? 'dialogSmall' : 'dialog'}
      className={`min-w-0 flex-1 ${isDanger ? 'font-semibold' : 'font-bold'}`}
      startIcon={confirmIcon}
      type={formId ? 'submit' : 'button'}
      form={formId}
      isLoading={isLoading}
      disabled={isConfirmDisabled}
      onClick={formId ? undefined : onConfirm}
    >
      {confirmLabel}
    </Button>
  );
  const cancelButton = confirmLabel && (
    <Button
      variant="quiet"
      size={isDanger ? 'dialogSmall' : 'dialog'}
      className={`font-semibold ${isDanger ? 'text-text' : 'w-26.25 shrink-0 text-text-muted'}`}
      disabled={isLoading}
      onClick={onCancel}
    >
      {cancelLabel}
    </Button>
  );
  const errorAlert = error && <Alert>{error}</Alert>;
  const titleId = `${id}-title`;
  const descriptionId = description ? `${id}-text` : undefined;

  return (
    <DialogFrame
      className={`max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden rounded-dialog ${SIZES[size]}`}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      isBusy={isLoading}
      onCancel={onCancel}
    >
      {isDanger ? (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {icon && (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-destructive-soft/60">
                  <img src={icon} alt="" />
                </span>
              )}
              <div className="flex min-w-0 flex-col">
                <h2 className="text-dialog-title font-bold text-text" id={titleId}>
                  {title}
                </h2>
                {description && (
                  <p className="text-caption text-text-muted" id={descriptionId}>
                    {description}
                  </p>
                )}
              </div>
            </div>
            <CloseButton className="size-7 rounded-xs" disabled={isLoading} onClick={onCancel} />
          </div>
          {children}
          {errorAlert}
          {confirmLabel && (
            <div className="flex items-center justify-end gap-2.5 pt-2">
              {cancelButton}
              {confirmButton}
            </div>
          )}
        </div>
      ) : (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line-soft px-6 pt-5 pb-4">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-dialog-title font-bold text-text" id={titleId}>
                {title}
              </h2>
              {description && (
                <p className="text-action text-text-muted" id={descriptionId}>
                  {description}
                </p>
              )}
            </div>
            <CloseButton className="size-8 rounded-sm" disabled={isLoading} onClick={onCancel} />
          </div>
          {children && (
            <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-6 py-5">{children}</div>
          )}
          {errorAlert && <div className="px-6 pb-2">{errorAlert}</div>}
          {confirmLabel && (
            <div className="flex shrink-0 items-center gap-4 bg-control-soft/10 px-6 py-4">
              {cancelButton}
              {confirmButton}
            </div>
          )}
        </div>
      )}
    </DialogFrame>
  );
}
