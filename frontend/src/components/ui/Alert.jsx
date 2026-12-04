const TONES = {
  error: { role: 'alert', className: 'bg-danger-soft text-danger' },
  success: { role: 'status', className: 'bg-success-soft text-success' },
  info: { role: 'status', className: 'bg-control-soft text-text' },
};

/** A message about a whole form or page. The message of one field belongs below that field. */
export function Alert({ tone = 'error', children }) {
  const { role, className } = TONES[tone];
  return (
    <div className={`w-full rounded-control px-4 py-3 text-sm ${className}`} role={role}>
      {children}
    </div>
  );
}
