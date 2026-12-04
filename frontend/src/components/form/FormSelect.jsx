import { FormController } from './FormController.jsx';
import { controlClassName } from './controlClassName.js';

/** options: [{ value, label }]. placeholder adds an empty first option. */
export function FormSelect({ name, control, label, options, placeholder, ...selectProps }) {
  return (
    <FormController name={name} control={control} label={label}>
      {(field) => (
        <select className={controlClassName} {...selectProps} {...field}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FormController>
  );
}
