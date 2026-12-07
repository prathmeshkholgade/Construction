import { useId } from 'react';

/**
 * A numbered part of a long form, as in Figma's Add Organization ("PART 01"): an icon tile, a
 * title, a line of text and the part number, then the fields.
 * - tone "primary": white icon on navy (Part 01); "soft": dark icon on light blue (Part 02).
 * icon: an image from assets/project.
 */
const ICON_TONES = {
  primary: 'bg-primary',
  soft: 'bg-tint',
};

export function NumberedFormCard({
  part,
  icon,
  tone = 'primary',
  title,
  description,
  headingLevel = 3,
  children,
}) {
  const titleId = useId();
  const Heading = `h${headingLevel}`;
  return (
    <section
      aria-labelledby={titleId}
      className="flex w-full min-w-0 flex-col gap-3 rounded-dialog bg-surface p-4 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-secondary pb-[13px]">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded-control ${ICON_TONES[tone]}`}
          >
            <img src={icon} alt="" />
          </span>
          <div className="min-w-0">
            <Heading id={titleId} className="text-[18px] leading-[24.75px] font-bold text-text">
              {title}
            </Heading>
            {description && (
              <p className="text-[13px] leading-[21.13px] text-text-muted">{description}</p>
            )}
          </div>
        </div>
        <span className="shrink-0 rounded-sm bg-control-soft px-2 py-1 text-code leading-[22px] font-bold whitespace-nowrap text-primary-strong uppercase">
          Part {String(part).padStart(2, '0')}
        </span>
      </div>
      {children}
    </section>
  );
}
