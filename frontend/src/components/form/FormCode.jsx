import { LIMITS } from '@construction/shared';
import { useState } from 'react';
import { FormController } from './FormController.jsx';

const { length } = LIMITS.verificationCode;
const BOXES = Array.from({ length }, (_, index) => index);

const moveToEnd = ({ target }) => {
  const { selectionStart, selectionEnd, value } = target;
  if (selectionStart === selectionEnd && selectionEnd !== value.length) {
    target.setSelectionRange(value.length, value.length);
  }
};

/**
 * One box per digit. The boxes are only a picture: in front of them is one invisible input, so
 * typing, deleting, pasting and screen readers work as in any other field.
 */
export function FormCode({ name, control, label, ...inputProps }) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <FormController name={name} control={control} label={label}>
      {({ onChange, onBlur, value, ...field }) => (
        <div className="relative">
          <div className="grid grid-cols-6 gap-2 sm:gap-3.5" aria-hidden="true">
            {BOXES.map((index) => {
              const isActive = isFocused && index === Math.min(value.length, length - 1);
              const look = isActive
                ? 'border-primary bg-surface ring-2 ring-primary/20'
                : 'border-line-strong bg-panel/50';
              return (
                <span
                  className={`flex h-16 items-center justify-center rounded-xl border text-2xl font-semibold text-text ${look} ${field['aria-invalid'] ? 'border-danger' : ''}`}
                  key={index}
                >
                  {value[index]}
                </span>
              );
            })}
          </div>
          <input
            className="absolute inset-0 size-full cursor-text opacity-0"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            {...inputProps}
            {...field}
            value={value}
            // A copied code can have spaces or dashes in it.
            onChange={({ target }) => onChange(target.value.replace(/[\s-]/g, '').slice(0, length))}
            onSelect={moveToEnd}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              setIsFocused(false);
              onBlur();
            }}
          />
        </div>
      )}
    </FormController>
  );
}
