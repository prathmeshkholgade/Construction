const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

/** '2026-10-01' becomes '01 Oct 2026'. No Date, so no time zone can move it. Else ''. */
export function formatDate(value) {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) ?? [];
  return day ? `${day} ${MONTHS[month - 1]} ${year}` : '';
}
