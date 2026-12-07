import calendarIcon from '../../assets/project/calendar-muted.svg';
import { formatDate } from '../../utils/formatDate.js';

const DAY = 24 * 60 * 60 * 1000;
const toDay = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};
const pad = (n) => String(n).padStart(2, '0');

/** Today's date in the browser's time zone, as 'YYYY-MM-DD'. */
export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whole days from today to the date, both 'YYYY-MM-DD': negative when it is past. */
export function daysUntil(date, today = localToday()) {
  return Math.round((toDay(date) - toDay(today)) / DAY);
}

/** "in 5 days", "in 1 day", "today", "1 day ago", "3 days ago" (figma.md design answer 5). */
export function countdownText(days) {
  if (days === 0) return 'today';
  const count = Math.abs(days);
  const noun = count === 1 ? 'day' : 'days';
  return days > 0 ? `in ${count} ${noun}` : `${count} ${noun} ago`;
}

/**
 * The planned date of a milestone with its countdown under it, in blue; a past date reads
 * "N days ago" in red. A completed milestone has no countdown.
 */
export function MilestoneCountdown({ plannedDate, status, today }) {
  const days = daysUntil(plannedDate, today);
  return (
    <div className="flex flex-col">
      <span className="flex items-center gap-1.5 text-count font-semibold whitespace-nowrap text-text">
        <img className="shrink-0" src={calendarIcon} alt="" />
        {formatDate(plannedDate)}
      </span>
      {status !== 'completed' && (
        <span
          className={`text-badge tracking-[0.6px] ${days < 0 ? 'text-danger' : 'text-brand-glow'}`}
        >
          {countdownText(days)}
        </span>
      )}
    </div>
  );
}
