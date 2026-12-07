import {
  APPROVAL_DECISIONS,
  APPROVAL_STATUSES,
  DEPENDENCY_TYPES,
  PERMISSIONS,
  PLANNING_LIMITS,
  valuesOf,
} from '../index.js';

// The database ENUMs repeat these slugs (docs/modules/planning/db.md); a stored slug must stay a
// plain identifier, and its order is the order of the migration's ENUM.
test.each([
  ['APPROVAL_STATUSES', APPROVAL_STATUSES, ['not_planned', 'pending', 'approved', 'rejected']],
  ['APPROVAL_DECISIONS', APPROVAL_DECISIONS, ['approved', 'rejected']],
  ['DEPENDENCY_TYPES', DEPENDENCY_TYPES, ['fs', 'ss', 'ff', 'sf']],
])('%s: the slugs of the database ENUM, each with a label', (_name, list, slugs) => {
  expect(valuesOf(list)).toEqual(slugs);
  for (const { value, label } of list) {
    expect(value).toMatch(/^[a-z]+(_[a-z]+)*$/);
    expect(label.length).toBeGreaterThan(1);
  }
});

test('every decision is an approval status', () => {
  expect(valuesOf(APPROVAL_STATUSES)).toEqual(expect.arrayContaining(valuesOf(APPROVAL_DECISIONS)));
});

test('the limits match the columns and the README', () => {
  expect(PLANNING_LIMITS).toEqual({
    name: 150,
    approvalNote: 1000,
    maxActivitiesPerProject: 200,
    maxSubActivitiesPerProject: 2000,
    maxLocationsPerSubActivity: 20,
    maxPredecessorsPerSubActivity: 20,
    lagDays: { min: -365, max: 365 },
    estimatedCost: { max: 9999999999999.99 },
  });
});

test('the planning module adds its two permissions', () => {
  expect(PERMISSIONS).toMatchObject({
    planningManage: 'planning.manage',
    planningApprove: 'planning.approve',
  });
  expect(new Set(Object.values(PERMISSIONS)).size).toBe(Object.keys(PERMISSIONS).length);
});
