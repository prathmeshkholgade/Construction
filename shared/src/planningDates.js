// Planning & Scheduling module: codes, outline numbers and working days, computed the same way by
// the API and the browser (docs/modules/planning/README.md, "Interfaces", DEC-040, DEC-041, DEC-045).
// Dates are YYYY-MM-DD text, read as UTC days, so no time zone moves them.
import { ACTIVITY_CODE_PREFIX } from './constants/planning.constants.js';
import { isCalendarDate } from './schemas/fields.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const SUNDAY = 0;

const toDay = (text) => Date.parse(`${text}T00:00:00Z`) / DAY_MS; // days since 1970-01-01
const fromDay = (day) => new Date(day * DAY_MS).toISOString().slice(0, 10);
const weekday = (day) => (((day + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday (4)

/** 1 -> "ACT-001", 1234 -> "ACT-1234". */
export const formatActivityCode = (codeNumber) =>
  `${ACTIVITY_CODE_PREFIX}${String(codeNumber).padStart(3, '0')}`;

/** Places in the current order, from 1: an activity "3.", its second sub-activity "3.2". */
export const formatOutlineNumber = (activityPlace, subActivityPlace) =>
  subActivityPlace === undefined ? `${activityPlace}.` : `${activityPlace}.${subActivityPlace}`;

/** Monday to Saturday (DEC-040). False for anything that is not a calendar date. */
export const isWorkingDay = (text) => isCalendarDate(text) && weekday(toDay(text)) !== SUNDAY;

/**
 * Working days from start to finish, both included: the "14 Working Days" chip.
 * Null unless both are calendar dates and the finish is not before the start.
 */
export const countWorkingDays = (start, finish) => {
  if (!isCalendarDate(start) || !isCalendarDate(finish) || finish < start) return null;
  const first = toDay(start);
  const days = toDay(finish) - first + 1;
  let sundays = Math.floor(days / 7);
  // The days left after whole weeks hold a Sunday if they reach it.
  const untilSunday = (7 - weekday(first)) % 7;
  if (days % 7 > untilSunday) sundays += 1;
  return days - sundays;
};

/**
 * The working day n working days after (n < 0: before) a date, which should be a working day
 * (planned dates always are). n = 0 gives the date itself.
 */
export const addWorkingDays = (text, n) => {
  let day = toDay(text);
  const step = Math.sign(n);
  for (let left = Math.abs(n); left > 0;) {
    day += step;
    if (weekday(day) !== SUNDAY) left -= 1;
  }
  return fromDay(day);
};

const planned = (side) => isCalendarDate(side?.plannedStart) && isCalendarDate(side?.plannedFinish);

/**
 * The earliest date a predecessor allows its successor, and which of the successor's dates it
 * limits (contract C1). The lag counts working days, Monday to Saturday, like the dates:
 * - FS: start, from the working day after the predecessor's finish, plus the lag;
 * - SS: start, from the predecessor's start, plus the lag;
 * - FF: finish, from the predecessor's finish, plus the lag;
 * - SF: finish, from the working day before the predecessor's start, plus the lag.
 * Null when the predecessor has no dates. The successor may always be later.
 */
export const dependencyLimit = ({ type, lagDays = 0 }, predecessor) => {
  if (!planned(predecessor)) return null;
  switch (type) {
    case 'fs':
      return {
        field: 'plannedStart',
        date: addWorkingDays(predecessor.plannedFinish, lagDays + 1),
      };
    case 'ss':
      return { field: 'plannedStart', date: addWorkingDays(predecessor.plannedStart, lagDays) };
    case 'ff':
      return { field: 'plannedFinish', date: addWorkingDays(predecessor.plannedFinish, lagDays) };
    case 'sf':
      return {
        field: 'plannedFinish',
        date: addWorkingDays(predecessor.plannedStart, lagDays - 1),
      };
    default:
      throw new RangeError(`Unknown dependency type: ${type}`);
  }
};

/**
 * True when a dependency's dates do not hold: a conflict. predecessor and successor:
 * { plannedStart, plannedFinish }; a side without dates has no conflict. A conflict caused by the
 * predecessor's save is only shown; a sub-activity's own save that breaks its predecessors is
 * refused (DEC-046).
 */
export const hasDependencyConflict = (dependency, predecessor, successor) => {
  const limit = dependencyLimit(dependency, predecessor);
  if (!limit || !planned(successor)) return false;
  return successor[limit.field] < limit.date;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-10-05" -> "05 Oct 2026", as dates are shown everywhere in the app. */
export const formatPlanDate = (text) => {
  const [year, month, day] = text.split('-');
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
};
