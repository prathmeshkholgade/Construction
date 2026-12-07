import { useState } from 'react';
import { formatDate } from '../../utils/formatDate.js';
import { ControlIcon } from './ControlIcon.jsx';
import { FormController } from './FormController.jsx';
import { useFormLook } from './formLooks.js';

/**
 * The browser's own date input, so the value is always YYYY-MM-DD. While it is not in use, the
 * date is shown as "01 Oct 2026" instead of in the format of the browser.
 * Opt-in (Add Milestone, Figma 2019:35491): iconAtEnd puts the icon at the right end, and
 * emptyText (for example "DD MMM YYYY") is shown in grey while there is no date. Without them
 * the field looks as before.
 */
export function FormDate({
  name,
  control,
  label,
  optional,
  icon,
  iconAtEnd = false,
  emptyText,
  ...inputProps
}) {
  const look = useFormLook();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <FormController name={name} control={control} label={label} optional={optional}>
      {({ onBlur, ...field }) => {
        const date = isFocused ? '' : formatDate(field.value);
        const text = date || (isFocused ? '' : emptyText);
        return (
          <div className="relative">
            <input
              className={`${look.control} date-control ${iconAtEnd ? 'pr-10' : 'pl-11'} focus-within:ring-2 focus-within:ring-primary ${text ? 'text-transparent!' : ''}`}
              type="date"
              {...inputProps}
              {...field}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                setIsFocused(false);
                onBlur();
              }}
            />
            {iconAtEnd ? (
              <img
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
                src={icon}
                alt=""
              />
            ) : (
              <ControlIcon src={icon} />
            )}
            {text && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 flex items-center ${iconAtEnd ? 'left-3.5' : 'left-11'} ${date ? '' : 'text-text-muted'}`}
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
