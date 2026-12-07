import {
  activityParamsSchema,
  approveSubActivitySchema,
  commonMessages,
  createActivitiesSchema,
  createSubActivitiesSchema,
  movePlanItemSchema,
  planningMessages as m,
  planParamsSchema,
  PLANNING_LIMITS,
  rejectSubActivitySchema,
  renameActivitySchema,
  subActivityLocationsSchema,
  subActivityParamsSchema,
  updateSubActivitySchema,
  validateSchema,
} from '../../index.js';

// 2026-10-12 is a Monday, 2026-10-18 a Sunday.
const MONDAY = '2026-10-12';
const SATURDAY = '2026-10-17';
const SUNDAY = '2026-10-18';
const { name: NAME_MAX, approvalNote: NOTE_MAX } = PLANNING_LIMITS;

const blanks = [undefined, null, '', '   ', 5];

describe('params', () => {
  test('accept ids and refuse anything else', () => {
    expect(validateSchema(planParamsSchema, { projectId: '7' }).value).toEqual({ projectId: 7 });
    expect(validateSchema(activityParamsSchema, { projectId: 7, activityId: 0 }).fields).toEqual({
      activityId: [commonMessages.id.invalid],
    });
    expect(
      validateSchema(subActivityParamsSchema, { projectId: 7, subActivityId: 'x' }).fields,
    ).toEqual({ subActivityId: [commonMessages.id.invalid] });
  });
});

describe('createActivitiesSchema', () => {
  const validate = (activities) => validateSchema(createActivitiesSchema, { activities });

  test('accepts blocks with and without sub-activities, trimmed, in order', () => {
    const result = validate([
      { name: ' Project  Planning ', subActivities: [{ name: 'Survey' }, { name: 'Design' }] },
      { name: 'Earthwork' },
    ]);
    expect(result).toEqual({
      value: {
        activities: [
          { name: 'Project Planning', subActivities: [{ name: 'Survey' }, { name: 'Design' }] },
          { name: 'Earthwork', subActivities: [] },
        ],
      },
      fields: null,
    });
  });

  test.each([undefined, null, [], 'x'])('activities %j is refused', (activities) => {
    expect(validate(activities).fields).toEqual({ activities: [m.activities.invalid] });
  });

  test('at most 200 activities in one request', () => {
    const many = (count) => Array.from({ length: count }, (_, i) => ({ name: `A${i}` }));
    expect(validate(many(200)).fields).toBeNull();
    expect(validate(many(201)).fields).toEqual({ activities: [m.activities.max] });
  });

  test('at most 2,000 sub-activities in one request, over all blocks', () => {
    const subs = (count) => Array.from({ length: count }, (_, i) => ({ name: `S${i}` }));
    const blocks = (a, b) => [
      { name: 'A', subActivities: subs(a) },
      { name: 'B', subActivities: subs(b) },
    ];
    expect(validate(blocks(1000, 1000)).fields).toBeNull();
    expect(validate(blocks(1000, 1001)).fields).toEqual({ activities: [m.subActivities.max] });
  });

  test('names are required and at most 150 characters, with the field path of the row', () => {
    for (const name of blanks) {
      expect(validate([{ name }]).fields).toEqual({
        'activities.0.name': [m.activityName.required],
      });
      expect(validate([{ name: 'A', subActivities: [{ name: 'S' }, { name }] }]).fields).toEqual({
        'activities.0.subActivities.1.name': [m.subActivityName.required],
      });
    }
    expect(validate([{ name: 'a'.repeat(NAME_MAX) }]).fields).toBeNull();
    expect(validate([{ name: 'a'.repeat(NAME_MAX + 1) }]).fields).toEqual({
      'activities.0.name': [m.activityName.max],
    });
    expect(
      validate([{ name: 'A', subActivities: [{ name: 'a'.repeat(NAME_MAX + 1) }] }]).fields,
    ).toEqual({ 'activities.0.subActivities.0.name': [m.subActivityName.max] });
  });

  test('sub-activities must be a list', () => {
    expect(validate([{ name: 'A', subActivities: 'x' }]).fields).toEqual({
      'activities.0.subActivities': [m.subActivities.invalid],
    });
  });

  test('unknown fields are refused', () => {
    expect(validate([{ name: 'A', code: 'ACT-001' }]).fields).toEqual({
      'activities.0.code': [commonMessages.unknownField],
    });
  });
});

describe('createSubActivitiesSchema', () => {
  const validate = (subActivities) => validateSchema(createSubActivitiesSchema, { subActivities });

  test('accepts one or more names', () => {
    expect(validate([{ name: 'Survey' }, { name: ' Design ' }]).value).toEqual({
      subActivities: [{ name: 'Survey' }, { name: 'Design' }],
    });
  });

  test.each([undefined, null, [], 'x'])('subActivities %j is refused', (subActivities) => {
    expect(validate(subActivities).fields).toEqual({ subActivities: [m.subActivities.required] });
  });

  test('at most 2,000, and each name is checked', () => {
    const subs = (count) => Array.from({ length: count }, (_, i) => ({ name: `S${i}` }));
    expect(validate(subs(2000)).fields).toBeNull();
    expect(validate(subs(2001)).fields).toEqual({ subActivities: [m.subActivities.max] });
    expect(validate([{ name: ' ' }]).fields).toEqual({
      'subActivities.0.name': [m.subActivityName.required],
    });
  });
});

describe('renameActivitySchema and movePlanItemSchema', () => {
  test('rename takes a required name', () => {
    expect(validateSchema(renameActivitySchema, { name: ' Earthwork ' }).value).toEqual({
      name: 'Earthwork',
    });
    expect(validateSchema(renameActivitySchema, {}).fields).toEqual({
      name: [m.activityName.required],
    });
  });

  test.each([0, -1, 1.5, 'x', null, undefined, 2001])('position %j is refused', (position) => {
    expect(validateSchema(movePlanItemSchema, { position }).fields).toEqual({
      position: [m.position.invalid],
    });
  });

  test('position 1 and 2,000 are accepted', () => {
    expect(validateSchema(movePlanItemSchema, { position: '1' }).value).toEqual({ position: 1 });
    expect(validateSchema(movePlanItemSchema, { position: 2000 }).fields).toBeNull();
  });
});

describe('updateSubActivitySchema', () => {
  const body = {
    name: 'Excavation',
    plannedStart: MONDAY,
    plannedFinish: SATURDAY,
    responsiblePartnerId: 4,
    assignedPersonId: 9,
    estimatedCost: 1250000.5,
  };
  const validate = (changes) => validateSchema(updateSubActivitySchema, { ...body, ...changes });

  test('accepts a full plan', () => {
    expect(validate()).toEqual({ value: body, fields: null });
  });

  test('a sub-activity with only a name is accepted, every other field null', () => {
    expect(validateSchema(updateSubActivitySchema, { name: 'Excavation' })).toEqual({
      value: {
        name: 'Excavation',
        plannedStart: null,
        plannedFinish: null,
        responsiblePartnerId: null,
        assignedPersonId: null,
        estimatedCost: null,
      },
      fields: null,
    });
  });

  test('empty fields become null', () => {
    const { value } = validate({
      plannedStart: '',
      plannedFinish: '',
      responsiblePartnerId: '',
      assignedPersonId: '',
      estimatedCost: '',
    });
    expect(value).toMatchObject({
      plannedStart: null,
      plannedFinish: null,
      responsiblePartnerId: null,
      assignedPersonId: null,
      estimatedCost: null,
    });
  });

  test('the name is required', () => {
    for (const name of blanks) {
      expect(validate({ name }).fields).toEqual({ name: [m.subActivityName.required] });
    }
  });

  test('the same day for start and finish is accepted', () => {
    expect(validate({ plannedFinish: MONDAY }).fields).toBeNull();
  });

  test.each([
    ['plannedStart', '2026-02-30', m.plannedStart.invalid],
    ['plannedStart', '12/10/2026', m.plannedStart.invalid],
    ['plannedStart', 20261012, m.plannedStart.invalid],
    ['plannedFinish', '2026-13-01', m.plannedFinish.invalid],
  ])('%s %j is refused', (field, value, message) => {
    expect(validate({ [field]: value }).fields).toEqual({ [field]: [message] });
  });

  test('a Sunday is refused for each date', () => {
    expect(validate({ plannedStart: SUNDAY, plannedFinish: '2026-10-19' }).fields).toEqual({
      plannedStart: [m.plannedStart.notWorkingDay],
    });
    expect(validate({ plannedFinish: SUNDAY }).fields).toEqual({
      plannedFinish: [m.plannedFinish.notWorkingDay],
    });
  });

  test('both dates or neither: the missing one gets the message', () => {
    expect(validate({ plannedFinish: null }).fields).toEqual({
      plannedFinish: [m.plannedFinish.required],
    });
    expect(validate({ plannedStart: null }).fields).toEqual({
      plannedStart: [m.plannedStart.required],
    });
  });

  test('a wrong date gets only its own message, not "before start" too', () => {
    expect(validate({ plannedStart: '2026-12-40', plannedFinish: MONDAY }).fields).toEqual({
      plannedStart: [m.plannedStart.invalid],
    });
  });

  test('a finish before the start is refused on the finish', () => {
    expect(validate({ plannedStart: SATURDAY, plannedFinish: MONDAY }).fields).toEqual({
      plannedFinish: [m.plannedFinish.beforeStart],
    });
  });

  test.each([0, -2, 1.5, 'x'])('responsible organization %j is refused', (responsiblePartnerId) => {
    expect(validate({ responsiblePartnerId }).fields).toEqual({
      responsiblePartnerId: [m.responsiblePartnerId.invalid],
    });
  });

  test('a person needs a responsible organization', () => {
    expect(validate({ responsiblePartnerId: null }).fields).toEqual({
      assignedPersonId: [m.assignedPersonId.withoutOrganization],
    });
    expect(validate({ responsiblePartnerId: null, assignedPersonId: null }).fields).toBeNull();
  });

  test.each([0, 'x'])('person %j is refused', (assignedPersonId) => {
    expect(validate({ assignedPersonId }).fields).toEqual({
      assignedPersonId: [m.assignedPersonId.invalid],
    });
  });

  test.each([
    [0, m.estimatedCost.positive],
    [-5, m.estimatedCost.positive],
    [10.555, m.estimatedCost.decimals],
    [10000000000000, m.estimatedCost.max],
    ['abc', m.estimatedCost.invalid],
  ])('estimated cost %j is refused', (estimatedCost, message) => {
    expect(validate({ estimatedCost }).fields).toEqual({ estimatedCost: [message] });
  });

  test('the largest cost and a cost as text are accepted', () => {
    expect(validate({ estimatedCost: 9999999999999.99 }).fields).toBeNull();
    expect(validate({ estimatedCost: '1250.75' }).value.estimatedCost).toBe(1250.75);
  });

  describe('predecessors', () => {
    test('left out means unchanged; sent, they get their defaults', () => {
      expect(validate().value).not.toHaveProperty('predecessors');
      expect(validate({ predecessors: [{ predecessorId: 3 }] }).value.predecessors).toEqual([
        { predecessorId: 3, type: 'fs', lagDays: 0 },
      ]);
      expect(validate({ predecessors: [] }).value.predecessors).toEqual([]);
    });

    test('the four types with a lead or a lag are accepted', () => {
      const predecessors = [
        { predecessorId: 1, type: 'fs', lagDays: 2 },
        { predecessorId: 2, type: 'ss', lagDays: -3 },
        { predecessorId: 3, type: 'ff', lagDays: 365 },
        { predecessorId: 4, type: 'sf', lagDays: -365 },
      ];
      expect(validate({ predecessors }).value.predecessors).toEqual(predecessors);
    });

    test.each([
      [{ predecessorId: 0 }, 'predecessors.0.predecessorId', m.predecessorId.invalid],
      [{}, 'predecessors.0.predecessorId', m.predecessorId.invalid],
      [{ predecessorId: 1, type: 'FS' }, 'predecessors.0.type', m.dependencyType.invalid],
      [{ predecessorId: 1, type: null }, 'predecessors.0.type', m.dependencyType.invalid],
      [{ predecessorId: 1, lagDays: 366 }, 'predecessors.0.lagDays', m.lagDays.invalid],
      [{ predecessorId: 1, lagDays: -366 }, 'predecessors.0.lagDays', m.lagDays.invalid],
      [{ predecessorId: 1, lagDays: 1.5 }, 'predecessors.0.lagDays', m.lagDays.invalid],
    ])('%j is refused', (row, path, message) => {
      expect(validate({ predecessors: [row] }).fields).toEqual({ [path]: [message] });
    });

    test('the same predecessor twice is refused on the later row', () => {
      const predecessors = [{ predecessorId: 3 }, { predecessorId: 5 }, { predecessorId: 3 }];
      expect(validate({ predecessors }).fields).toEqual({
        'predecessors.2.predecessorId': [m.predecessorId.duplicate],
      });
    });

    test('at most 20, and a list', () => {
      const rows = (count) => Array.from({ length: count }, (_, i) => ({ predecessorId: i + 1 }));
      expect(validate({ predecessors: rows(20) }).fields).toBeNull();
      expect(validate({ predecessors: rows(21) }).fields).toEqual({
        predecessors: [m.predecessors.max],
      });
      expect(validate({ predecessors: null }).fields).toEqual({
        predecessors: [m.predecessors.invalid],
      });
    });
  });

  test('the status and other server fields cannot be sent', () => {
    expect(validate({ approvalStatus: 'approved' }).fields).toEqual({
      approvalStatus: [commonMessages.unknownField],
    });
  });
});

describe('subActivityLocationsSchema', () => {
  const validate = (structureItemIds) =>
    validateSchema(subActivityLocationsSchema, { structureItemIds });

  test('accepts 0 to 20 items, in order', () => {
    expect(validate([]).value).toEqual({ structureItemIds: [] });
    expect(validate(['5', 2]).value).toEqual({ structureItemIds: [5, 2] });
    const twenty = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(validate(twenty).fields).toBeNull();
    expect(validate([...twenty, 21]).fields).toEqual({
      structureItemIds: [m.structureItemIds.max],
    });
  });

  test.each([undefined, null, 'x'])('%j is refused', (value) => {
    expect(validate(value).fields).toEqual({ structureItemIds: [m.structureItemIds.invalid] });
  });

  test('a wrong id is refused at its place, a repeated one at the later place', () => {
    expect(validate([1, 0]).fields).toEqual({ 'structureItemIds.1': [m.structureItemIds.item] });
    expect(validate([1, 2, 1]).fields).toEqual({
      'structureItemIds.2': [m.structureItemIds.duplicate],
    });
  });
});

describe('approve and reject', () => {
  const SEEN = '2026-12-07T10:15:30.000Z';
  const approve = (changes) =>
    validateSchema(approveSubActivitySchema, { lastEditedAt: SEEN, ...changes });
  const reject = (changes) =>
    validateSchema(rejectSubActivitySchema, {
      lastEditedAt: SEEN,
      reason: 'Dates clash',
      ...changes,
    });

  test('the approve note is optional, trimmed, empty stored as null', () => {
    expect(approve().value).toEqual({ lastEditedAt: SEEN, note: null });
    expect(approve({ note: '  ' }).value.note).toBeNull();
    expect(approve({ note: ' Go ahead ' }).value.note).toBe('Go ahead');
  });

  test('the approve note is at most 1,000 characters and text', () => {
    expect(approve({ note: 'a'.repeat(NOTE_MAX) }).fields).toBeNull();
    expect(approve({ note: 'a'.repeat(NOTE_MAX + 1) }).fields).toEqual({ note: [m.note.max] });
    expect(approve({ note: 5 }).fields).toEqual({ note: [m.note.invalid] });
  });

  test('the rejection reason is required and at most 1,000 characters', () => {
    for (const reason of blanks) {
      expect(reject({ reason }).fields).toEqual({ reason: [m.reason.required] });
    }
    expect(reject({ reason: ' Dates clash ' }).value).toEqual({
      lastEditedAt: SEEN,
      reason: 'Dates clash',
    });
    expect(reject({ reason: 'a'.repeat(NOTE_MAX + 1) }).fields).toEqual({
      reason: [m.reason.max],
    });
  });

  test('both carry the lastEditedAt that was seen, as ISO text', () => {
    expect(approve({ lastEditedAt: '2026-12-07T10:15:30Z' }).value.lastEditedAt).toBe(SEEN);
    for (const lastEditedAt of [undefined, null, '', 'yesterday', 5]) {
      expect(approve({ lastEditedAt }).fields).toEqual({ lastEditedAt: [m.lastEditedAt.invalid] });
      expect(reject({ lastEditedAt }).fields).toEqual({ lastEditedAt: [m.lastEditedAt.invalid] });
    }
  });
});

describe('API messages', () => {
  test('a loop names its codes', () => {
    expect(m.predecessors.cycle(['ACT-004', 'ACT-007', 'ACT-004'])).toBe(
      'These predecessors would make a loop: ACT-004 → ACT-007 → ACT-004',
    );
  });

  test('a save that breaks a predecessor names it, its type and the earliest date', () => {
    expect(m.plannedStart.breaksPredecessor('ACT-002', 'FS', '15 Oct 2026')).toBe(
      'ACT-002 (FS) needs this to start on or after 15 Oct 2026',
    );
    expect(m.plannedFinish.breaksPredecessor('ACT-005', 'FF', '14 Oct 2026')).toBe(
      'ACT-005 (FF) needs this to finish on or after 14 Oct 2026',
    );
  });

  test('a linked structure item counts its sub-activities', () => {
    expect(m.structureItemLinked(1)).toBe(
      'This item or an item below it is linked to 1 sub-activity. Remove it from their locations first',
    );
    expect(m.structureItemLinked(1200)).toContain('linked to 1,200 sub-activities');
  });
});
