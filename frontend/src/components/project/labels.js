import {
  MILESTONE_STATUSES,
  PARTNER_ROLES,
  PARTNER_TYPES,
  PROJECT_EXECUTION_STAGES,
  PROJECT_TYPES,
} from '@construction/shared';

const labelsOf = (list) => Object.fromEntries(list.map(({ value, label }) => [value, label]));
const lookup = (labels) => (value) => (value ? (labels[value] ?? value) : value);

/** The labels of the stored slugs, from shared/ (README, "Objects"). An unknown slug shows as is. */
export const projectTypeLabel = lookup(labelsOf(PROJECT_TYPES));
export const executionStageLabel = lookup(labelsOf(PROJECT_EXECUTION_STAGES));
export const partnerTypeLabel = lookup(labelsOf(PARTNER_TYPES));
export const partnerRoleLabel = lookup(labelsOf(PARTNER_ROLES));
export const milestoneStatusLabel = lookup(labelsOf(MILESTONE_STATUSES));

/**
 * The project status badge: a Badge tone and the text. In Progress reads "Active", as on the
 * dashboard (figma.md, "Differences from Figma").
 */
const PROJECT_STATUS_BADGES = {
  planning: { tone: 'planning', text: 'PLANNING' },
  in_progress: { tone: 'progress', text: 'ACTIVE' },
  on_hold: { tone: 'hold', text: 'ON HOLD' },
  completed: { tone: 'closed', text: 'COMPLETED' },
  cancelled: { tone: 'closed', text: 'CANCELLED' },
};
export const projectStatusBadge = (status) =>
  PROJECT_STATUS_BADGES[status] ?? { tone: 'closed', text: String(status ?? '').toUpperCase() };

/**
 * Milestone status badge tones (figma.md design answer 7). Badge has no success or danger tone
 * yet, so Completed and Delayed use the nearest existing tones until that is decided.
 */
const MILESTONE_TONES = {
  upcoming: 'closed',
  in_progress: 'progress',
  completed: 'progress',
  delayed: 'hold',
};
export const milestoneStatusTone = (status) => MILESTONE_TONES[status] ?? 'closed';

/** "1 member", "4 members". */
export const membersText = (count) => `${count} ${count === 1 ? 'member' : 'members'}`;
