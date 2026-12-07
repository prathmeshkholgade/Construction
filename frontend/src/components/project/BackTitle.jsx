import { Link } from 'react-router';
import backIcon from '../../assets/project/back-chevron.svg';

/**
 * The page title with a back arrow, as in Figma's Add Organization (2057:46034). The top bar holds
 * the page's h1, so the title is an h2. children: shown after the title, such as a code badge.
 */
export function BackTitle({ backTo, backLabel, children, title }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 py-[5px]">
      <Link
        to={backTo}
        aria-label={backLabel}
        className="flex size-4 shrink-0 items-center justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <img src={backIcon} alt="" />
      </Link>
      <h2 className="min-w-0 text-[18px] leading-[21px] font-semibold tracking-[-0.6px] break-words text-primary-strong">
        {title}
      </h2>
      {children}
    </div>
  );
}
