import { COUNTRIES } from '@construction/shared';
import { useId } from 'react';
import { useController } from 'react-hook-form';
import chevronIcon from '../../assets/icons/chevron-down.svg';
import tinyChevronIcon from '../../assets/icons/chevron-down-tiny.svg';
import { ControlIcon } from './ControlIcon.jsx';
import { FieldLayout } from './FieldLayout.jsx';
import { useFormLook } from './formLooks.js';

const DIAL_CODES = new Map(COUNTRIES.map(({ code, dialCode }) => [code, dialCode]));

/**
 * Country code and number: two fields of the form under one label.
 * compact: the narrow country code with small text of the organization form.
 * optional: the look marks the label as optional, as for the other fields.
 */
export function FormPhone({
  countryName,
  numberName,
  control,
  label,
  icon,
  placeholder,
  compact = false,
  optional = false,
}) {
  const look = useFormLook();
  const id = useId();
  const errorId = `${id}-error`;
  const country = useController({ name: countryName, control });
  const number = useController({ name: numberName, control });
  const countryError = country.fieldState.error?.message;
  const numberError = number.fieldState.error?.message;
  const error = [countryError, numberError].filter(Boolean).join('. ');
  const describedBy = error ? errorId : undefined;
  const code = country.field.value;

  return (
    <FieldLayout id={id} label={label} optional={optional} errorId={errorId} error={error}>
      <div className={`flex ${compact ? 'gap-1' : 'gap-2'}`}>
        <div className={`relative shrink-0 ${compact ? 'w-[86px]' : 'w-32'}`}>
          {/* The list shows full names. Closed, the text over it is short, as in Figma. */}
          <select
            className={`${look.control} appearance-none text-transparent!`}
            aria-label={`${label}: country code`}
            autoComplete="tel-country-code"
            aria-invalid={Boolean(countryError)}
            aria-describedby={describedBy}
            {...country.field}
          >
            {COUNTRIES.map((option) => (
              <option className="text-text" key={option.code} value={option.code}>
                {`${option.name} (${option.dialCode})`}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 flex items-center ${compact ? 'left-2 text-caption' : 'left-3 text-body'}`}
          >
            {DIAL_CODES.has(code) && `${DIAL_CODES.get(code)} (${code})`}
          </span>
          <img
            className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"
            src={compact ? tinyChevronIcon : chevronIcon}
            alt=""
          />
        </div>
        <div className="relative min-w-0 flex-1">
          <input
            className={`${look.control} ${icon ? 'pl-11' : ''}`}
            id={id}
            type="tel"
            autoComplete="tel-national"
            placeholder={placeholder}
            aria-invalid={Boolean(numberError)}
            aria-describedby={describedBy}
            {...number.field}
          />
          {icon && <ControlIcon src={icon} />}
        </div>
      </div>
    </FieldLayout>
  );
}
