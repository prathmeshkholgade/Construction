import chevronIcon from '../../assets/icons/chevron-down.svg';
import { ControlIcon } from './ControlIcon.jsx';
import { FormController } from './FormController.jsx';
import { useFormLook } from './formLooks.js';

/** options: [{ value, label }]. placeholder adds an empty first option. */
export function FormSelect({
  name,
  control,
  label,
  optional,
  options,
  placeholder,
  icon,
  ...selectProps
}) {
  const look = useFormLook();
  return (
    <FormController name={name} control={control} label={label} optional={optional}>
      {(field) => (
        <div className="relative">
          <select
            className={`${look.control} appearance-none pr-8 ${icon ? 'pl-11' : ''} ${field.value ? '' : 'text-placeholder!'}`}
            {...selectProps}
            {...field}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.map((option) => (
              <option className="text-text" key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {icon && <ControlIcon src={icon} />}
          <img
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
            src={chevronIcon}
            alt=""
          />
        </div>
      )}
    </FormController>
  );
}
