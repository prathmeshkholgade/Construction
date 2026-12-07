import { isEmptyValue, orDash } from './emptyValue.js';

/**
 * The tiles of Figma's "Project Information": a small capital label over a value, "—" when the
 * value is empty. emphasis: the larger bold value of "Project Value". icon: a small image before
 * the value (the pin of "Location"), left out when the value is empty.
 */
export function InfoTile({ label, value, icon, emphasis = false }) {
  const valueClass = emphasis
    ? 'text-[16px] leading-5 font-bold tracking-[-0.16px]'
    : 'text-body font-semibold';
  return (
    <div className="flex min-w-0 flex-col rounded-xl bg-surface px-4 py-3">
      <dt className="text-badge font-bold text-text-muted uppercase">{label}</dt>
      <dd className={`flex min-w-0 items-center gap-1 pt-0.5 break-words text-text ${valueClass}`}>
        {icon && !isEmptyValue(value) && <img className="shrink-0" src={icon} alt="" />}
        <span className="min-w-0">{orDash(value)}</span>
      </dd>
    </div>
  );
}

/**
 * The tinted grid around the tiles: four columns, two below 1024 px and one below 640 px
 * (figma.md design answer 11).
 */
export function InfoTileGrid({ children }) {
  return (
    <dl className="grid w-full grid-cols-1 gap-3 rounded-card bg-control-soft/40 p-3 pb-4 sm:grid-cols-2 lg:grid-cols-4">
      {children}
    </dl>
  );
}

/** A labelled block of free text, such as the project description, "—" when empty. */
export function InfoText({ label, value }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <p className="text-badge font-bold text-text-muted uppercase">{label}</p>
      <p className="rounded-control bg-control p-2 text-[13px] leading-[21.13px] break-words whitespace-pre-line text-text">
        {orDash(value)}
      </p>
    </div>
  );
}
