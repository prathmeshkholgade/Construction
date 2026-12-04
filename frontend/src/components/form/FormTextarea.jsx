import { FormController } from './FormController.jsx';
import { controlClassName } from './controlClassName.js';

export function FormTextarea({ name, control, label, rows = 4, ...textareaProps }) {
  return (
    <FormController name={name} control={control} label={label}>
      {(field) => (
        <textarea className={controlClassName} rows={rows} {...textareaProps} {...field} />
      )}
    </FormController>
  );
}
