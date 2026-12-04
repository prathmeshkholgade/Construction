import {
  CLOSED_PROJECT_STATUSES,
  COUNTRIES,
  COUNTRY_CODES,
  DEFAULT_COUNTRY,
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
