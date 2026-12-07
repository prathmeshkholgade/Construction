// The database stores `value`. The `label` is what users see, and can change without a migration.
// Adding a value needs a migration (DEC-006).
export const DEPARTMENTS = [
  { value: 'operations', label: 'Operations' },
  { value: 'management', label: 'Management' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'planning', label: 'Planning' },
  { value: 'procurement', label: 'Procurement' },
  { value: 'finance', label: 'Finance' },
  { value: 'quality_safety', label: 'Quality & Safety' },
  { value: 'human_resources', label: 'Human Resources' },
  { value: 'administration', label: 'Administration' },
  { value: 'other', label: 'Other' },
];

export const USER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' },
];

/** The `nextStep` of a session. Null means that onboarding is finished. */
export const ONBOARDING_STEPS = {
  verifyEmail: 'verify_email',
  profile: 'profile',
  organization: 'organization',
};

/** Stored as they are shown, because custom role names will be free text in the same column. */
export const BUILT_IN_ROLES = {
  superAdministrator: 'Super Administrator',
  administrator: 'Administrator',
  projectManager: 'Project Manager',
  member: 'Member',
};

/** Later modules add theirs here and in their own seeder. */
export const PERMISSIONS = {
  projectsView: 'projects.view',
  projectsCreate: 'projects.create',
  projectsEdit: 'projects.edit',
  membersView: 'members.view',
  membersManage: 'members.manage',
  superAdministratorsManage: 'super_administrators.manage',
  organizationTransferOwnership: 'organization.transfer_ownership',
  // Project module (docs/modules/project/README.md, "Roles and permissions")
  partnersManage: 'partners.manage',
  milestonesManage: 'milestones.manage',
  // Project Structure module (docs/modules/project-structure/README.md, "Roles and permissions")
  projectStructureManage: 'project_structure.manage',
  // Planning & Scheduling module (docs/modules/planning/README.md, "Roles and permissions")
  planningManage: 'planning.manage',
  planningApprove: 'planning.approve',
};
