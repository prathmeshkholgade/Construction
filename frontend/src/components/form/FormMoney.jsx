import { useState } from 'react';
import { flushSync } from 'react-dom';
import { formatAmount } from '../../utils/formatAmount.js';
import { FormController } from './FormController.jsx';
import { useFormLook } from './formLooks.js';

/**
 * An amount in rupees. The form keeps plain digits such as 250000000.50. While the field is not
 * in use they are shown as 25,00,00,000.50. A pasted amount may have commas, spaces or ₹.
 */
export function FormMoney({ name, control, label, optional, ...inputProps }) {
  const look = useFormLook();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <FormController name={name} control={control} label={label} optional={optional}>
      {({ value, onChange, onBlur, ...field }) => (
        <div className="relative">
          <input
            className={`${look.control} pl-8`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            {...inputProps}
            {...field}
            value={isFocused ? value : formatAmount(value)}
            onChange={(event) => onChange(event.target.value.replace(/[₹,\s]/g, ''))}
            onFocus={({ target }) => {
              // Changing the text drops the selection that Tab makes, so select it again.
              flushSync(() => setIsFocused(true));
              target.select();
            }}
            onBlur={() => {
              setIsFocused(false);
              onBlur();
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-ui font-semibold"
          >
            ₹
          </span>
        </div>
      )}
    </FormController>
  );
}
