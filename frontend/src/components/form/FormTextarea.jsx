import { FormController } from './FormController.jsx';
import { useFormLook } from './formLooks.js';

/** maxCharacters shows a counter. The shared schema enforces the limit, so typing is not cut off. */
export function FormTextarea({
  name,
  control,
  label,
  optional,
  maxCharacters,
  rows = 4,
  ...textareaProps
}) {
  const look = useFormLook();
  const counter = (value) => (
    <span className="font-body text-caption">
      {`${value.length} / ${maxCharacters} characters`}
    </span>
  );
  return (
    <FormController
      name={name}
      control={control}
      label={label}
      optional={optional}
      aside={maxCharacters && counter}
    >
      {(field) => (
        <textarea
          className={`${look.textarea} resize-y`}
          rows={rows}
          {...textareaProps}
          {...field}
        />
      )}
    </FormController>
  );
}
