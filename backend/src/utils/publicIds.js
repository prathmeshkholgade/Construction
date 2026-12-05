/** 124 becomes ORG-000124. Only shown to people, never used to look something up. */
export function formatOrganizationId(id) {
  return `ORG-${String(id).padStart(6, '0')}`;
}

/** 1 becomes PRJ-001, 1000 becomes PRJ-1000. Counted per organization. */
export function formatProjectCode(codeNumber) {
  return `PRJ-${String(codeNumber).padStart(3, '0')}`;
}
