import { useId } from 'react';
import { Controller } from 'react-hook-form';

/**
 * The reusable react-hook-form Controller: label, error text and accessibility for any input.
 * children receives the props to spread on the input. Build new field types on top of this.
 */
export function FormController({ name, control, label, children }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <div className="flex flex-col gap-1">
          <label className="font-semibold" htmlFor={id}>
            {label}
          </label>
          {children({
            ...field,
            id,
            'aria-invalid': Boolean(error),
            'aria-describedby': error ? errorId : undefined,
          })}
          {error && (
            <p className="text-danger" id={errorId} role="alert">
              {error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}
