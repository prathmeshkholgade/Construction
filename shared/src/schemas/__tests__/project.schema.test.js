import {
  commonMessages,
  createProjectSchema,
  LIMITS,
  listProjectsQuerySchema,
  PROJECT_TYPES,
  projectMessages as m,
  validateSchema,
} from '../../index.js';

const project = {
  name: 'Example Tower',
  type: 'residential',
  location: 'Pune, Maharashtra',
  value: 250000000,
  startDate: '2026-10-01',
  expectedCompletionDate: '2028-09-30',
  description: 'Two towers\nand parking',
};
const validate = (changes) => validateSchema(createProjectSchema, { ...project, ...changes });

test('accepts a full form and keeps the dates as text', () => {
  expect(validate()).toEqual({ value: project, fields: null });
});

test('accepts every project type', () => {
  for (const { value } of PROJECT_TYPES) expect(validate({ type: value }).fields).toBeNull();
});

test.each([undefined, null, '', '  '])('an empty description (%j) becomes null', (description) => {
  expect(validate({ description }).value.description).toBeNull();
});

test.each(['name', 'location'])('%s is required and limited', (field) => {
  const max = LIMITS.project[field];
  expect(validate({ [field]: 'a'.repeat(max) }).fields).toBeNull();
  expect(validate({ [field]: 'a'.repeat(max + 1) }).fields).toEqual({ [field]: [m[field].max] });
  for (const empty of [undefined, '', '  ', 5]) {
    expect(validate({ [field]: empty }).fields).toEqual({ [field]: [m[field].required] });
  }
});

test.each([
  [0.01, 0.01],
  ['25.50', 25.5],
  [LIMITS.project.maxValue, LIMITS.project.maxValue],
  ['9999999999999.99', LIMITS.project.maxValue],
])('accepts the value %j', (value, expected) => {
  expect(validate({ value }).value.value).toBe(expected);
});

test('the same day for start and completion is accepted', () => {
  expect(validate({ expectedCompletionDate: project.startDate }).fields).toBeNull();
});

test('a wrong start date does not also blame the completion date', () => {
  expect(validate({ startDate: '9999-99-99' }).fields).toEqual({
    startDate: [m.startDate.invalid],
  });
});

test.each([
  ['type', undefined, m.type.invalid],
  ['type', 'Residential', m.type.invalid],
  ['value', undefined, m.value.required],
  ['value', '', m.value.required],
  ['value', 'abc', m.value.required],
  ['value', '25,00,000', m.value.required],
  ['value', 0, m.value.positive],
  ['value', -1, m.value.positive],
  ['value', 1.005, m.value.decimals],
  ['value', 10000000000000, m.value.max],
  ['value', '99999999999999999999', m.value.max],
  ['startDate', undefined, m.startDate.invalid],
  ['startDate', '', m.startDate.invalid],
  ['startDate', '2026-02-30', m.startDate.invalid],
  ['startDate', '01/10/2026', m.startDate.invalid],
  ['startDate', '2026-10-01T00:00:00Z', m.startDate.invalid],
  ['startDate', '0026-10-01', m.startDate.invalid],
  ['expectedCompletionDate', undefined, m.expectedCompletionDate.invalid],
  ['expectedCompletionDate', '2026-13-01', m.expectedCompletionDate.invalid],
  ['expectedCompletionDate', '2026-09-30', m.expectedCompletionDate.beforeStart],
  ['description', 5, m.description.invalid],
  ['description', 'a'.repeat(501), m.description.max],
  ['createdByUserId', 1, commonMessages.unknownField],
  ['organizationId', 1, commonMessages.unknownField],
  ['status', 'planning', commonMessages.unknownField],
  ['currency', 'USD', commonMessages.unknownField],
])('rejects %s %j', (field, value, message) => {
  expect(validate({ [field]: value }).fields).toEqual({ [field]: [message] });
});

test('a description of 500 characters is accepted', () => {
  expect(validate({ description: 'a'.repeat(500) }).fields).toBeNull();
});

test('the list query has pages of 20 and refuses other keys', () => {
  expect(validateSchema(listProjectsQuerySchema, {}).value).toEqual({ page: 1, pageSize: 20 });
  expect(validateSchema(listProjectsQuerySchema, { organizationId: 2 }).fields).toEqual({
    organizationId: [commonMessages.unknownField],
  });
});
