import { useController } from 'react-hook-form';

export function FormCheckbox({ name, control, label }) {
  const {
    field: { value, ...field },
  } = useController({ name, control });
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-text-muted">
      <input
        className="size-4 cursor-pointer accent-primary outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        type="checkbox"
        checked={value}
        {...field}
      />
      {label}
    </label>
  );
}
