import { FormController } from '../form/FormController.jsx';
import { Avatar } from '../ui/Avatar.jsx';
import { partnerTypeLabel } from './labels.js';

/**
 * A form field that picks one partner from a list (Choose an organization): one radio per
 * partner, with its initials, name, partner type and code. The value is the partner's id.
 * partners: Available partners ({ id, code, name, type }).
 */
export function PartnerPicker({ name, control, label, partners }) {
  return (
    <FormController name={name} control={control} label={label}>
      {({ value, onChange, onBlur, ref, id, ...aria }) => (
        <div
          role="radiogroup"
          id={id}
          aria-label={label}
          {...aria}
          className="flex max-h-60 flex-col gap-1 overflow-y-auto rounded-control"
        >
          {partners.map((partner, index) => {
            const isChosen = value === partner.id;
            return (
              <label
                key={partner.id}
                className={`flex cursor-pointer items-center gap-3 rounded-control px-3 py-2 has-focus-visible:ring-2 has-focus-visible:ring-primary ${
                  isChosen ? 'bg-tint' : 'hover:bg-control-soft'
                }`}
              >
                <input
                  ref={index === 0 ? ref : undefined}
                  type="radio"
                  name={name}
                  className="sr-only"
                  checked={isChosen}
                  onChange={() => onChange(partner.id)}
                  onBlur={onBlur}
                />
                <Avatar name={partner.name} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-cell font-semibold text-text">{partner.name}</span>
                  <span className="text-caption text-text-muted">
                    {partnerTypeLabel(partner.type)} · {partner.code}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      )}
    </FormController>
  );
}
