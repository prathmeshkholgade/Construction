/**
 * A count with its noun, as in Figma.
 * - soft: on light blue with an optional icon, for example "4 members" in a table.
 * - plain: small grey capitals without a box, for example "3 Levels" or "1 row".
 * - raised: a small white box, for example the "IMPACT:" counts of a delete dialog;
 *   tone "danger" makes the text red (the deleted item).
 */
const VARIANTS = {
  soft: 'gap-1.5 rounded-xs bg-control-soft px-2 py-0.5 text-count font-medium text-text',
  plain: 'gap-1 text-badge font-bold text-placeholder',
  raised: 'rounded-xs bg-surface px-2 py-0.5 text-badge shadow-control',
};
const RAISED_TONES = {
  default: 'font-normal text-text',
  danger: 'font-bold text-destructive',
};

export function CountPill({ variant = 'soft', tone = 'default', icon, children }) {
  const toneClass = variant === 'raised' ? RAISED_TONES[tone] : '';
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap ${VARIANTS[variant]} ${toneClass}`}
    >
      {icon && <img className="shrink-0" src={icon} alt="" />}
      {children}
    </span>
  );
}
