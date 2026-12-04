import { useId } from 'react';
import { useController } from 'react-hook-form';
import { FieldLayout } from './FieldLayout.jsx';

/**
 * The reusable react-hook-form Controller: label, error text and accessibility for any input.
 * children receives the props to spread on the input. Build new field types on top of this.
 * aside can be a function of the current value.
 * deps: names of fields to check again when this one changes, after the first submit.
 */
export function FormController({ name, control, label, optional, aside, deps, children }) {
  const id = useId();
  const errorId = `${id}-error`;
  const {
    field,
    fieldState: { error },
  } = useController({ name, control, rules: { deps } });

  return (
    <FieldLayout
      id={id}
      label={label}
      optional={optional}
      aside={typeof aside === 'function' ? aside(field.value) : aside}
      errorId={errorId}
      error={error?.message}
    >
      {children({
        ...field,
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
    </FieldLayout>
  );
}
