import {
  CLOSED_PROJECT_STATUSES,
  COUNTRIES,
  COUNTRY_CODES,
  ASSIGNED_PERSON_STATUSES,
  DEFAULT_COUNTRY,
  MILESTONE_STATUSES,
  PARTNER_ROLES,
  PARTNER_TYPES,
  PERMISSIONS,
  PROJECT_EXECUTION_STAGES,
  PROJECT_PARTNER_STATUSES,
  PROJECT_STATUSES,
  valuesOf,
} from '../index.js';

test('every country has a unique code, a name and a dial code', () => {
  expect(new Set(COUNTRY_CODES).size).toBe(COUNTRIES.length);
  for (const { code, name, dialCode } of COUNTRIES) {
    expect(code).toMatch(/^[A-Z]{2}$/);
    expect(name.length).toBeGreaterThan(2);
    expect(dialCode).toMatch(/^\+[1-9][0-9]{0,2}$/);
  }
});

test('the default country is India, +91', () => {
  const country = COUNTRIES.find(({ code }) => code === DEFAULT_COUNTRY);
  expect(country).toEqual({ code: 'IN', name: 'India', dialCode: '+91' });
});

test('the closed statuses are project statuses', () => {
  expect(valuesOf(PROJECT_STATUSES)).toEqual(expect.arrayContaining(CLOSED_PROJECT_STATUSES));
});

// The database ENUMs repeat these slugs; a slug is stored, so it must stay a plain identifier.
test.each([
  ['PROJECT_EXECUTION_STAGES', PROJECT_EXECUTION_STAGES, 8],
  ['PARTNER_TYPES', PARTNER_TYPES, 5],
  ['PARTNER_ROLES', PARTNER_ROLES, 9],
  ['PROJECT_PARTNER_STATUSES', PROJECT_PARTNER_STATUSES, 2],
  ['ASSIGNED_PERSON_STATUSES', ASSIGNED_PERSON_STATUSES, 2],
  ['MILESTONE_STATUSES', MILESTONE_STATUSES, 4],
])('%s: unique snake_case slugs and a label each', (_name, list, length) => {
  expect(list).toHaveLength(length);
  expect(new Set(valuesOf(list)).size).toBe(length);
  for (const { value, label } of list) {
    expect(value).toMatch(/^[a-z]+(_[a-z]+)*$/);
    expect(label.length).toBeGreaterThan(1);
  }
});

test('a new project starts at the first execution stage, Planning', () => {
  expect(PROJECT_EXECUTION_STAGES[0]).toEqual({ value: 'planning', label: 'Planning' });
});

test('the project module adds its two permissions', () => {
  expect(PERMISSIONS).toMatchObject({
    partnersManage: 'partners.manage',
    milestonesManage: 'milestones.manage',
  });
  expect(new Set(Object.values(PERMISSIONS)).size).toBe(Object.keys(PERMISSIONS).length);
});
