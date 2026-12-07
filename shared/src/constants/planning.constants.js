// Planning & Scheduling module (docs/modules/planning/README.md and db.md).
// Kept in its own file so it merges cleanly with other modules' shared changes.

/** Approval status of a sub-activity (DEC-042). Not planned is shown as "—". */
export const APPROVAL_STATUSES = [
  { value: 'not_planned', label: 'Not planned' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

/** The decisions kept in the approval history. */
export const APPROVAL_DECISIONS = [
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

/** Dependency types (DEC-041). Stored as lower-case slugs, shown as FS, SS, FF and SF. */
export const DEPENDENCY_TYPES = [
  { value: 'fs', label: 'FS', description: 'Finish to start' },
  { value: 'ss', label: 'SS', description: 'Start to start' },
  { value: 'ff', label: 'FF', description: 'Finish to finish' },
  { value: 'sf', label: 'SF', description: 'Start to finish' },
];

// Lengths match the columns; migrations repeat them as literals.
export const PLANNING_LIMITS = {
  name: 150,
  approvalNote: 1000,
  maxActivitiesPerProject: 200,
  maxSubActivitiesPerProject: 2000,
  maxLocationsPerSubActivity: 20,
  maxPredecessorsPerSubActivity: 20,
  lagDays: { min: -365, max: 365 },
  // DECIMAL(15,2), as project value (DEC-006, DEC-044).
  estimatedCost: { max: 9999999999999.99 },
};

/** Shown as ACT-001: at least three digits (DEC-045). */
export const ACTIVITY_CODE_PREFIX = 'ACT-';
