import { useId } from 'react';
import lockIcon from '../../../assets/icons/lock-muted.svg';
import verifiedIcon from '../../../assets/icons/verified.svg';
import { FieldLayout } from '../../../components/form/FieldLayout.jsx';
import { useFormLook } from '../../../components/form/formLooks.js';

/** The verified address, shown but not sent: it is changed elsewhere. */
export function LockedEmail({ email }) {
  const look = useFormLook();
  const id = useId();
  const badge = (
    <span className="flex items-center gap-1 rounded-sm bg-tint px-1.5 py-0.5 text-micro font-bold text-primary-strong">
      <img src={verifiedIcon} alt="" />
      Verified
    </span>
  );
  return (
    <FieldLayout id={id} label="Work Email" aside={badge}>
      <div className="relative">
        <input
          className={`${look.control} bg-secondary! pr-9 text-text-muted!`}
          id={id}
          type="email"
          value={email}
          readOnly
          aria-readonly="true"
        />
        <img
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
          src={lockIcon}
          alt=""
        />
      </div>
    </FieldLayout>
  );
}
