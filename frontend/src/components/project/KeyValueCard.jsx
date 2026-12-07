import { useId } from 'react';
import { isEmptyValue, orDash } from './emptyValue.js';

/**
 * Figma's "Organization Information": a card with a light blue title bar and label-value rows in
 * two columns, one column below 768 px (figma.md design answer 11). Children are KeyValueColumn.
 */
export function KeyValueCard({ title, headingLevel = 3, children }) {
  const titleId = useId();
  const Heading = `h${headingLevel}`;
  return (
    <section
      aria-labelledby={titleId}
      className="w-full min-w-0 overflow-hidden rounded-card bg-surface"
    >
      <div className="bg-control-soft px-6 py-3">
        <Heading id={titleId} className="text-section font-semibold text-primary-strong">
          {title}
        </Heading>
      </div>
      <div className="flex flex-col gap-3 p-6 md:flex-row md:gap-12">{children}</div>
    </section>
  );
}

export function KeyValueColumn({ children }) {
  return <dl className="flex min-w-0 flex-1 flex-col gap-3">{children}</dl>;
}

/**
 * One row: the label on the left in small capitals, the value on the right, "—" when empty.
 * - strong: the semibold value (Organization Name, Designation, Assigned Personnel).
 * - email: the value is a mailto link in blue.
 * - note: smaller grey text after the value, for example "(Project Manager)".
 * A React element as value (a badge) is shown as it is.
 */
export function KeyValueRow({ label, value, strong = false, email = false, note }) {
  const valueClass = `text-cell text-text ${strong ? 'font-semibold' : 'font-normal'}`;
  let content = orDash(value);
  if (email && !isEmptyValue(value)) {
    content = (
      <a className="text-brand-glow hover:underline" href={`mailto:${value}`}>
        {value}
      </a>
    );
  }
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-table-head font-semibold text-text-muted uppercase">{label}</dt>
      <dd className={`min-w-0 text-right break-words ${valueClass}`}>
        {content}
        {note && !isEmptyValue(value) && (
          <span className="text-caption tracking-[0.12px] text-text-muted"> {note}</span>
        )}
      </dd>
    </div>
  );
}
