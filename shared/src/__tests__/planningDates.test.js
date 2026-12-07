import {
  addWorkingDays,
  countWorkingDays,
  dependencyLimit,
  formatActivityCode,
  formatOutlineNumber,
  formatPlanDate,
  hasDependencyConflict,
  isWorkingDay,
} from '../index.js';

// 2026-10-12 is a Monday, 2026-10-18 a Sunday.
const MONDAY = '2026-10-12';
const SATURDAY = '2026-10-17';
const SUNDAY = '2026-10-18';
const NEXT_MONDAY = '2026-10-19';

describe('codes and outline numbers', () => {
  test.each([
    [1, 'ACT-001'],
    [42, 'ACT-042'],
    [999, 'ACT-999'],
    [1234, 'ACT-1234'],
  ])('code number %i is %s', (number, code) => {
    expect(formatActivityCode(number)).toBe(code);
  });

  test('an activity is "3." and its second sub-activity "3.2"', () => {
    expect(formatOutlineNumber(3)).toBe('3.');
    expect(formatOutlineNumber(3, 2)).toBe('3.2');
  });
});

describe('isWorkingDay', () => {
  test('Monday to Saturday are working days, Sunday is not', () => {
    const week = ['2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16'];
    for (const day of [...week, SATURDAY]) expect(isWorkingDay(day)).toBe(true);
    expect(isWorkingDay(SUNDAY)).toBe(false);
  });

  test.each(['2026-02-30', '12/10/2026', '', null, undefined, 20261012])(
    '%j is not a date, so not a working day',
    (value) => {
      expect(isWorkingDay(value)).toBe(false);
    },
  );
});

describe('countWorkingDays', () => {
  test.each([
    [MONDAY, MONDAY, 1],
    [MONDAY, SATURDAY, 6],
    [MONDAY, NEXT_MONDAY, 7],
    [SATURDAY, NEXT_MONDAY, 2],
    [SUNDAY, SUNDAY, 0],
    ['2026-10-01', '2026-10-31', 27], // October 2026 has 4 Sundays
    ['2026-12-28', '2027-01-04', 7], // across a year
    ['2024-02-26', '2024-03-02', 6], // across 29 February
  ])('%s to %s is %i working days', (start, finish, days) => {
    expect(countWorkingDays(start, finish)).toBe(days);
  });

  test('a finish before the start or a missing date gives null', () => {
    expect(countWorkingDays(SATURDAY, MONDAY)).toBeNull();
    expect(countWorkingDays(MONDAY, null)).toBeNull();
    expect(countWorkingDays('x', MONDAY)).toBeNull();
  });
});

describe('addWorkingDays', () => {
  test.each([
    [MONDAY, 0, MONDAY],
    [MONDAY, 5, SATURDAY],
    [SATURDAY, 1, NEXT_MONDAY],
    [NEXT_MONDAY, -1, SATURDAY],
    [MONDAY, 12, '2026-10-26'],
    ['2026-12-31', 1, '2027-01-01'],
  ])('%s plus %i working days is %s', (date, n, result) => {
    expect(addWorkingDays(date, n)).toBe(result);
  });
});

describe('hasDependencyConflict', () => {
  // Predecessor: Monday 12 to Wednesday 14 October.
  const predecessor = { plannedStart: MONDAY, plannedFinish: '2026-10-14' };
  const at = (plannedStart, plannedFinish = plannedStart) => ({ plannedStart, plannedFinish });

  test.each([
    // FS: from the working day after the finish (Thursday 15), plus the lag.
    ['fs', 0, at('2026-10-15'), false],
    ['fs', 0, at('2026-10-14'), true],
    ['fs', 2, at('2026-10-17'), false],
    ['fs', 2, at('2026-10-16'), true],
    ['fs', -1, at('2026-10-14'), false],
    // SS: from the start, plus the lag.
    ['ss', 0, at(MONDAY), false],
    ['ss', 1, at(MONDAY), true],
    // FF: the successor's finish from the predecessor's finish, plus the lag.
    ['ff', 0, at(MONDAY, '2026-10-14'), false],
    ['ff', 0, at(MONDAY, '2026-10-13'), true],
    // SF: the successor's finish from the working day before the start (Saturday 10), plus the lag.
    ['sf', 0, at('2026-10-10'), false],
    ['sf', 0, at('2026-10-09'), true],
    ['sf', 1, at(MONDAY), false],
  ])('%s with lag %i: conflict is %s', (type, lagDays, successor, conflict) => {
    expect(hasDependencyConflict({ type, lagDays }, predecessor, successor)).toBe(conflict);
  });

  test('FS over a Sunday: a finish on Saturday allows a start on Monday', () => {
    expect(hasDependencyConflict({ type: 'fs' }, at(SATURDAY), at(NEXT_MONDAY))).toBe(false);
  });

  test('a side without dates is never a conflict', () => {
    expect(hasDependencyConflict({ type: 'fs' }, at(null, null), at(MONDAY))).toBe(false);
    expect(hasDependencyConflict({ type: 'fs' }, predecessor, at(null, null))).toBe(false);
  });

  test('an unknown type is a programming error', () => {
    expect(() => hasDependencyConflict({ type: 'xx' }, predecessor, at(MONDAY))).toThrow(
      RangeError,
    );
  });
});

describe('dependencyLimit (C1, DEC-046)', () => {
  const predecessor = { plannedStart: MONDAY, plannedFinish: '2026-10-14' };

  test.each([
    ['fs', 0, 'plannedStart', '2026-10-15'],
    ['ss', 0, 'plannedStart', MONDAY],
    ['ff', 0, 'plannedFinish', '2026-10-14'],
    ['sf', 0, 'plannedFinish', '2026-10-10'],
  ])('%s with lag %i limits the successor %s from %s', (type, lagDays, field, date) => {
    expect(dependencyLimit({ type, lagDays }, predecessor)).toEqual({ field, date });
  });

  test('the lag counts working days: Sundays are skipped', () => {
    // FS from a Wednesday finish with lag 3: Thursday + 3 working days = Monday, over Sunday 18.
    expect(dependencyLimit({ type: 'fs', lagDays: 3 }, predecessor)).toEqual({
      field: 'plannedStart',
      date: NEXT_MONDAY,
    });
    // SS with a lead of 1 from Monday 12: Saturday 10.
    expect(dependencyLimit({ type: 'ss', lagDays: -1 }, predecessor).date).toBe('2026-10-10');
  });

  test('a predecessor without dates sets no limit', () => {
    expect(dependencyLimit({ type: 'fs' }, { plannedStart: null, plannedFinish: null })).toBeNull();
  });

  test('a predecessor that moves later puts its successor in conflict', () => {
    // The predecessor's own save is accepted; the successor is shown as a conflict (DEC-046).
    const successor = { plannedStart: '2026-10-15', plannedFinish: '2026-10-16' };
    expect(hasDependencyConflict({ type: 'fs' }, predecessor, successor)).toBe(false);
    const moved = { plannedStart: MONDAY, plannedFinish: '2026-10-15' };
    expect(hasDependencyConflict({ type: 'fs' }, moved, successor)).toBe(true);
  });
});

describe('formatPlanDate', () => {
  test.each([
    ['2026-10-05', '05 Oct 2026'],
    ['2027-01-31', '31 Jan 2027'],
    ['2026-12-01', '01 Dec 2026'],
  ])('%s is shown as %s', (text, shown) => {
    expect(formatPlanDate(text)).toBe(shown);
  });
});
