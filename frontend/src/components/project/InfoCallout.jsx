import infoIcon from '../../assets/project/info-light.svg';

/** A light blue note with an "i" in a navy circle, as in Part 02 of Add Organization. */
export function InfoCallout({ children }) {
  return (
    <div
      role="note"
      className="flex w-full gap-3 rounded-control bg-control-soft p-3 shadow-control"
    >
      <span className="shrink-0 pt-0.5">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary-strong">
          <img src={infoIcon} alt="" />
        </span>
      </span>
      <p className="min-w-0 text-[13px] leading-[21.13px] text-text-muted">{children}</p>
    </div>
  );
}
