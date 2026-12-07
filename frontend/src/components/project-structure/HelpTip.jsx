import { useId } from 'react';
import infoIcon from '../../assets/project-structure/info.svg';
import arrowIcon from '../../assets/project-structure/tooltip-arrow.svg';

/**
 * The ⓘ after a Generate label and its tooltip (Figma 2019:37888), shown on hover and on keyboard
 * focus. label names the field: "About Item type".
 */
export function HelpTip({ label, text }) {
  const id = useId();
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
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-2.5 w-52.5 -translate-x-1/2 rounded-md bg-ink py-1 pr-4.5 pl-2.25 text-tooltip text-on-primary normal-case shadow-md group-focus-within/tip:visible group-hover/tip:visible"
      >
        {text}
        <img
          className="absolute top-full left-1/2 -mt-px -translate-x-1/2"
          src={arrowIcon}
          alt=""
        />
      </span>
    </span>
  );
}
