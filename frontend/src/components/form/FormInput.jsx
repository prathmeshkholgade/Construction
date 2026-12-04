import { FormController } from './FormController.jsx';
import { controlClassName } from './controlClassName.js';

/** Text, email, password, number, date... Other props go to the <input>. */
export function FormInput({ name, control, label, type = 'text', ...inputProps }) {
  return (
    <FormController name={name} control={control} label={label}>
      {(field) => <input className={controlClassName} type={type} {...inputProps} {...field} />}
    </FormController>
  );
}
