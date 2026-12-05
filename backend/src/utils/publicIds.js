/** 124 becomes ORG-000124. Only shown to people, never used to look something up. */
export function formatOrganizationId(id) {
  return `ORG-${String(id).padStart(6, '0')}`;
}

/** 1 becomes PRJ-001, 1000 becomes PRJ-1000. Counted per organization. */
export function formatProjectCode(codeNumber) {
  return `PRJ-${String(codeNumber).padStart(3, '0')}`;
}

/** 1 becomes PTR-001, 1000 becomes PTR-1000. Counted per organization (project module). */
export function formatPartnerCode(codeNumber) {
  return `PTR-${String(codeNumber).padStart(3, '0')}`;
}

/** 1 becomes GATE-01, 100 becomes GATE-100. Counted per project and never reused (DEC-015). */
export function formatGateCode(gateNumber) {
  return `GATE-${String(gateNumber).padStart(2, '0')}`;
}
