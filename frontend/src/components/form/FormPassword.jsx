import { useState } from 'react';
import eyeIcon from '../../assets/icons/eye.svg';
import lockIcon from '../../assets/icons/lock.svg';
import { ControlIcon } from './ControlIcon.jsx';
import { FormController } from './FormController.jsx';
import { useFormLook } from './formLooks.js';

/** autoComplete: current-password or new-password, so password managers work. */
export function FormPassword({ name, control, label, autoComplete, deps }) {
  const look = useFormLook();
  const [isVisible, setIsVisible] = useState(false);
  return (
    <FormController name={name} control={control} label={label} deps={deps}>
      {(field) => (
        <div className="relative">
          <input
            className={`${look.control} pr-11 pl-11`}
            type={isVisible ? 'text' : 'password'}
            placeholder="••••••••••••"
            autoComplete={autoComplete}
            autoCapitalize="none"
            spellCheck={false}
            {...field}
          />
          <ControlIcon src={lockIcon} />
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-control outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`${isVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onClick={() => setIsVisible(!isVisible)}
          >
            <img src={eyeIcon} alt="" />
            {isVisible && <span className="absolute h-px w-5 rotate-45 bg-text-muted" />}
          </button>
        </div>
      )}
    </FormController>
  );
}
