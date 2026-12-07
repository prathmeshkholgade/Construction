import {
  COUNTRIES,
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

/** Milestone status badge tones (figma.md design answer 7, product owner 2026-12-07). */
const MILESTONE_TONES = {
  upcoming: 'closed',
  in_progress: 'progress',
  completed: 'success',
  delayed: 'danger',
};
export const milestoneStatusTone = (status) => MILESTONE_TONES[status] ?? 'closed';

/** "1 member", "4 members". */
export const membersText = (count) => `${count} ${count === 1 ? 'member' : 'members'}`;

/** Partner and member status on this project (figma.md design answer 7): Active or Inactive. */
export const activeStatusBadge = (status) =>
  status === 'inactive' ? { tone: 'closed', text: 'Inactive' } : { tone: 'warm', text: 'Active' };

const COUNTRY_BY_CODE = new Map(COUNTRIES.map((country) => [country.code, country]));

/** The country's name for its code, for example "India" for "IN". */
export const countryLabel = (code) => COUNTRY_BY_CODE.get(code)?.name ?? code;

/** "+91 98765 43210", or null without a number. */
export const phoneText = (country, number) => {
  if (!number) return null;
  const dialCode = COUNTRY_BY_CODE.get(country)?.dialCode;
  return dialCode ? `${dialCode} ${number}` : number;
};

/** "1 Allocated Member", "4 Allocated Members". */
export const allocatedText = (count) => `${count} Allocated ${count === 1 ? 'Member' : 'Members'}`;
