import accessIcon from '../../assets/project/platform-access.svg';
import { EMPTY_VALUE, isEmptyValue } from './emptyValue.js';

/** A member's project role in a round pill; the primary contact's has a navy dot (Figma "Project Members"). */
export function RolePill({ children, hasDot = false }) {
  if (isEmptyValue(children))
    return <span className="text-cell text-text-muted">{EMPTY_VALUE}</span>;
  return (
    <span className="inline-flex h-5 max-w-full items-center gap-1 rounded-xl bg-secondary px-2.5 py-0.5">
      {hasDot && (
        <span className="size-1.5 shrink-0 rounded-xl bg-primary-strong" aria-hidden="true" />
      )}
      <span className="truncate text-[10px] leading-3 font-semibold text-primary-strong">
        {children}
      </span>
    </span>
  );
}

/** "Platform Access": contacts have no login yet, so it reads "No access" (DEC-014). */
export function AccessPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 whitespace-nowrap">
      <img src={accessIcon} alt="" />
      <span className="text-micro leading-4 font-semibold tracking-[0.13px] text-text">
        No access
      </span>
    </span>
  );
}
