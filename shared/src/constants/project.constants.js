export const PROJECT_TYPES = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'mixed_use', label: 'Mixed Use' },
  { value: 'other', label: 'Other' },
];

export const PROJECT_STATUSES = [
  { value: 'planning', label: 'Planning' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

/** Projects in these statuses do not count as active. */
export const CLOSED_PROJECT_STATUSES = ['completed', 'cancelled'];

export const CURRENCIES = [{ value: 'INR', label: 'INR' }];

/** The construction phase a project is in, separate from its status (docs/modules/project/README.md). */
export const PROJECT_EXECUTION_STAGES = [
  { value: 'planning', label: 'Planning' },
  { value: 'design_approvals', label: 'Design & Approvals' },
  { value: 'site_mobilisation', label: 'Site Mobilisation' },
  { value: 'substructure_works', label: 'Substructure Works' },
  { value: 'superstructure_works', label: 'Superstructure Works' },
  { value: 'mep_finishing_works', label: 'MEP & Finishing Works' },
  { value: 'testing_commissioning', label: 'Testing & Commissioning' },
  { value: 'handover', label: 'Handover' },
];
