import {
  commonMessages,
  LIMITS,
  MILESTONE_STATUSES,
  milestoneMessages as m,
  milestoneParamsSchema,
  milestoneSchema,
  validateSchema,
} from '../../index.js';
import { latestToday } from '../fields.js';

const milestone = {
  name: 'Foundation Completion',
  description: 'All pile caps cast',
  plannedDate: '2027-03-01',
  status: 'upcoming',
  criticalPathGate: true,
};
const validate = (changes) => validateSchema(milestoneSchema, { ...milestone, ...changes });
const completed = (actualDate) => validate({ status: 'completed', actualDate });

test('accepts a full form; the actual date is null when not completed', () => {
  expect(validate()).toEqual({ value: { ...milestone, actualDate: null }, fields: null });
});

test('optional fields default: no description, not a critical path gate', () => {
  const { value } = validate({ description: '  ', criticalPathGate: undefined });
  expect(value).toMatchObject({ description: null, criticalPathGate: false });
});

test('accepts every status, with the actual date only when completed', () => {
  for (const { value } of MILESTONE_STATUSES) {
    const actualDate = value === 'completed' ? '2026-12-01' : undefined;
    expect(validate({ status: value, actualDate }).fields).toBeNull();
  }
});

test('the status is required and from the list', () => {
  for (const status of [undefined, '', 'cancelled']) {
    expect(validate({ status }).fields).toEqual({ status: [m.status.invalid] });
  }
});

test('the name is required and limited', () => {
  const max = LIMITS.milestone.name;
  expect(validate({ name: 'a'.repeat(max) }).fields).toBeNull();
  expect(validate({ name: 'a'.repeat(max + 1) }).fields).toEqual({ name: [m.name.max] });
  expect(validate({ name: ' ' }).fields).toEqual({ name: [m.name.required] });
});

test('the description is limited', () => {
  const max = LIMITS.milestone.description;
  expect(validate({ description: 'a'.repeat(max) }).fields).toBeNull();
  expect(validate({ description: 'a'.repeat(max + 1) }).fields).toEqual({
    description: [m.description.max],
  });
});

test.each([undefined, '', '2027-02-30', '01-03-2027', 20270301])(
  'refuses the planned date %j',
  (plannedDate) => {
    expect(validate({ plannedDate }).fields).toEqual({ plannedDate: [m.plannedDate.invalid] });
  },
);

test('a completed milestone needs a valid actual date', () => {
  for (const empty of [undefined, '', null]) {
    expect(completed(empty).fields).toEqual({ actualDate: [m.actualDate.required] });
  }
  expect(completed('2026-13-01').fields).toEqual({ actualDate: [m.actualDate.invalid] });
});

test('the actual date may be before or after the planned date, up to today', () => {
  expect(completed('2020-01-01').fields).toBeNull();
  expect(completed(latestToday()).fields).toBeNull();
});

test('the actual date cannot be after today', () => {
  const tomorrow = new Date(`${latestToday()}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  expect(completed(tomorrow.toISOString().slice(0, 10)).fields).toEqual({
    actualDate: [m.actualDate.future],
  });
});

test('other statuses must leave the actual date empty', () => {
  for (const status of ['upcoming', 'in_progress', 'delayed']) {
    expect(validate({ status, actualDate: '2026-12-01' }).fields).toEqual({
      actualDate: [m.actualDate.notAllowed],
    });
    expect(validate({ status, actualDate: '' }).value.actualDate).toBeNull();
  }
});

test('critical path gate is a yes or no', () => {
  expect(validate({ criticalPathGate: 'yes' }).fields).toEqual({
    criticalPathGate: [m.criticalPathGate.invalid],
  });
});

test('the gate code is given by the server, never sent', () => {
  expect(validate({ gateNumber: 3 }).fields).toEqual({ gateNumber: [commonMessages.unknownField] });
});

test('latestToday is the date in UTC+14', () => {
  expect(latestToday(new Date('2026-12-05T09:59:59Z'))).toBe('2026-12-05');
  expect(latestToday(new Date('2026-12-05T10:00:00Z'))).toBe('2026-12-06');
});

test('route params are positive ids', () => {
  expect(validateSchema(milestoneParamsSchema, { projectId: '1', milestoneId: '2' }).value).toEqual(
    { projectId: 1, milestoneId: 2 },
  );
});
