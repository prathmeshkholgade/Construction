import { useController } from 'react-hook-form';

/**
 * isSmallAtTop (opt-in, Critical Path Gate in Add Milestone, Figma 2019:35491): a 13 px box at the
 * top of a label of several lines, 8 px from it. Without it the checkbox looks as before.
 */
export function FormCheckbox({ name, control, label, isSmallAtTop = false }) {
  const {
    field: { value, ...field },
  } = useController({ name, control });
  return (
    <label
      className={`flex cursor-pointer text-sm text-text-muted ${isSmallAtTop ? 'items-start gap-2' : 'items-center gap-2.5'}`}
    >
      <input
        className={`${isSmallAtTop ? 'mt-0.5 size-[13px] shrink-0' : 'size-4'} cursor-pointer accent-primary outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`}
        type="checkbox"
        checked={value}
        {...field}
      />
      {label}
    </label>
  );
}
