import { useFormLook } from './formLooks.js';

/** Label, control and error text of one field. `aside` is shown at the right of the label. */
export function FieldLayout({ id, label, optional = false, aside, errorId, error, children }) {
  const look = useFormLook();
  return (
    <div className={`flex min-w-0 flex-col ${look.field}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-1 items-center">
          <label className={look.label} htmlFor={id}>
            {label}
          </label>
          {look.required && !optional && (
            <span aria-hidden="true" className={look.required}>
              &nbsp;*
            </span>
          )}
          {look.optional && optional && <span className={look.optional}>{look.optionalText}</span>}
        </div>
        {aside}
      </div>
      {children}
      {error && (
        <p className="font-body text-caption text-danger" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
