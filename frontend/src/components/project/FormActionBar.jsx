import { Link } from 'react-router';
import backIcon from '../../assets/project/back-chevron.svg';

/**
 * The white bar under a long form, as in Figma's Add Organization (2057:46196): "Back" at the
 * left, the form's buttons at the right. children: the buttons.
 */
export function FormActionBar({ backTo, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-3">
      <Link
        to={backTo}
        className="flex items-center gap-2 rounded-sm text-base leading-[19px] tracking-[-0.6px] text-primary-strong outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <img src={backIcon} alt="" />
        Back
      </Link>
      <div className="flex items-center justify-end gap-3">{children}</div>
    </div>
  );
}
