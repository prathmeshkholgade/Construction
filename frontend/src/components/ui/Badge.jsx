/**
 * The small labels of Figma.
 * - status: a dot and the text, for example "ACTIVE" or "UPCOMING". Tones follow the project
 *   statuses of tokens.css (progress, planning, hold, closed) plus `warm` (orange dot on blue),
 *   `success` and `danger`.
 * - type: a flat label, for example "Contractor". Tones: navy, peach, sky.
 * - code: an ID such as "PRJ-001".
 * The text is shown as given: write it in capitals where Figma does.
 */
const STATUS_TONES = {
  progress: { box: 'bg-status-progress-soft text-status-progress', dot: 'bg-status-progress-dot' },
  planning: { box: 'bg-status-planning-soft text-status-planning', dot: 'bg-status-planning-dot' },
  hold: { box: 'bg-status-hold-soft text-status-hold', dot: 'bg-status-hold-dot' },
  closed: { box: 'bg-status-closed-soft text-note', dot: 'bg-status-closed-dot' },
  warm: { box: 'bg-control-soft text-primary-strong', dot: 'bg-warm' },
  // Project module (milestone Completed and Delayed, figma.md design answer 7): no Figma frame.
  success: { box: 'bg-success-soft text-success', dot: 'bg-success' },
  danger: { box: 'bg-danger-soft text-danger', dot: 'bg-danger' },
};
const TYPE_TONES = {
  navy: 'bg-secondary text-primary-strong',
  peach: 'bg-peach text-on-peach',
  sky: 'bg-tint text-text',
};

const BOX = 'inline-flex shrink-0 items-center rounded-xs px-2 py-0.5 whitespace-nowrap';

export function Badge({ variant = 'status', tone, children }) {
  if (variant === 'code') {
    return <span className={`${BOX} bg-tint text-code font-bold text-code-ink`}>{children}</span>;
  }
  if (variant === 'type') {
    return (
      <span className={`${BOX} text-badge font-semibold ${TYPE_TONES[tone ?? 'navy']}`}>
        {children}
      </span>
    );
  }
  const { box, dot } = STATUS_TONES[tone ?? 'progress'];
  return (
    <span className={`${BOX} gap-1.5 text-badge font-bold ${box}`}>
      <span className={`size-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}
