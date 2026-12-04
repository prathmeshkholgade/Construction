import { useState } from 'react';
import { formatDate } from '../../utils/formatDate.js';
import { ControlIcon } from './ControlIcon.jsx';
import { FormController } from './FormController.jsx';
import { useFormLook } from './formLooks.js';

/**
 * The browser's own date input, so the value is always YYYY-MM-DD. While it is not in use, the
 * date is shown as "01 Oct 2026" instead of in the format of the browser.
 */
export function FormDate({ name, control, label, optional, icon, ...inputProps }) {
  const look = useFormLook();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <FormController name={name} control={control} label={label} optional={optional}>
      {({ onBlur, ...field }) => {
        const text = isFocused ? '' : formatDate(field.value);
        return (
          <div className="relative">
            <input
              className={`${look.control} date-control pl-11 focus-within:ring-2 focus-within:ring-primary ${text ? 'text-transparent!' : ''}`}
              type="date"
              {...inputProps}
              {...field}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                setIsFocused(false);
                onBlur();
              }}
            />
            <ControlIcon src={icon} />
            {text && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-11 flex items-center"
              >
                {text}
              </span>
            )}
          </div>
        );
      }}
    </FormController>
  );
}
