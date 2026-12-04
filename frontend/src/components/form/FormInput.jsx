import { ControlIcon } from './ControlIcon.jsx';
import { FormController } from './FormController.jsx';
import { useFormLook } from './formLooks.js';

/** Text, email, number... Other props go to the <input>. icon: an image from assets/icons. */
export function FormInput({
  name,
  control,
  label,
  optional,
  aside,
  icon,
  type = 'text',
  ...inputProps
}) {
  const look = useFormLook();
  return (
    <FormController name={name} control={control} label={label} optional={optional} aside={aside}>
      {(field) => (
        <div className="relative">
          <input
            className={`${look.control} ${icon ? 'pl-11' : ''}`}
            type={type}
            {...inputProps}
            {...field}
          />
          {icon && <ControlIcon src={icon} />}
        </div>
      )}
    </FormController>
  );
}
