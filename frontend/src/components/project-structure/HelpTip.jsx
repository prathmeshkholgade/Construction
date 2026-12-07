import { useId } from 'react';
import infoIcon from '../../assets/project-structure/info.svg';
import arrowIcon from '../../assets/project-structure/tooltip-arrow.svg';

// Where the 210 px box sits against the 14 px icon, and where its arrow points (Figma 2019:37888,
// 2019:38000, 2019:38112): centred, or moved so it stays inside the dialog at the edges.
const ALIGN = {
  center: { box: 'left-1/2 -translate-x-1/2', arrow: 'left-1/2' },
  // The box starts 84 px before the icon's centre.
  start: { box: '-left-19.25', arrow: 'left-21' },
  // The box ends 71 px after the icon's centre.
  end: { box: '-right-16', arrow: 'left-34.75' },
};

/**
 * The ⓘ after a Generate label and its tooltip, shown on hover and on keyboard focus. label
 * names the field: "About Item type". align: "start" for a field at the left edge of the card,
 * "end" at the right edge. The 9 px right padding gives the lines Figma breaks (its text runs
 * into its 17.5 px padding); the shadow is Figma's, no shadow token has these values.
 */
export function HelpTip({ label, text, align = 'center' }) {
  const id = useId();
  const place = ALIGN[align];
  return (
    <span className="group/tip relative flex">
      <button
        type="button"
        className="flex size-3.5 cursor-help items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={`About ${label}`}
        aria-describedby={id}
      >
        <img src={infoIcon} alt="" />
      </button>
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none invisible absolute bottom-full z-20 mb-2.75 w-52.5 rounded-md bg-ink pt-[4.42px] pr-2.25 pb-[5.27px] pl-2.25 text-tooltip text-on-primary normal-case shadow-[0_4px_6px_-1px_rgb(0_0_0/0.15),0_2px_4px_-2px_rgb(0_0_0/0.1)] group-focus-within/tip:visible group-hover/tip:visible ${place.box}`}
      >
        {text}
        <img
          className={`absolute top-full -mt-px -translate-x-1/2 ${place.arrow}`}
          src={arrowIcon}
          alt=""
        />
      </span>
    </span>
  );
}
