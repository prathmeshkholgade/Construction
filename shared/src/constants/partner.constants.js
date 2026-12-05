// Partners and their people on projects (docs/modules/project/README.md, DEC-014).

/** What kind of firm a partner is. Shown in the "CONTRACT TYPE" column. */
export const PARTNER_TYPES = [
  { value: 'contractor', label: 'Contractor' },
  { value: 'subcontractor', label: 'Subcontractor' },
  { value: 'consultant', label: 'Consultant' },
  { value: 'supplier', label: 'Supplier' },
  { value: 'other', label: 'Other' },
];

/** What a partner does on one project. Shown as "Organization role". */
export const PARTNER_ROLES = [
  { value: 'main_contractor', label: 'Main Contractor' },
  { value: 'subcontractor', label: 'Subcontractor' },
  { value: 'architect', label: 'Architect' },
  { value: 'structural_consultant', label: 'Structural Consultant' },
  { value: 'mep_consultant', label: 'MEP Consultant' },
  { value: 'project_management_consultant', label: 'Project Management Consultant' },
  { value: 'quantity_surveyor', label: 'Quantity Surveyor' },
  { value: 'supplier', label: 'Supplier' },
  { value: 'other', label: 'Other' },
];

export const PROJECT_PARTNER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export const ASSIGNED_PERSON_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];
