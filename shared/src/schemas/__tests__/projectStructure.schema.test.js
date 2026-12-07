import {
  commonMessages,
  createStructureItemSchema,
  generateStructureSchema,
  moveStructureItemSchema,
  PROJECT_STRUCTURE_LIMITS,
  projectStructureMessages as m,
  STRUCTURE_NUMBER_FORMATS,
  structureItemParamsSchema,
  structureParamsSchema,
  structureSpecificationsSchema,
  updateStructureItemSchema,
  validateSchema,
} from '../../index.js';

const { item, generate, specification } = PROJECT_STRUCTURE_LIMITS;

describe('params', () => {
  test('accept ids and refuse anything else', () => {
    expect(validateSchema(structureParamsSchema, { projectId: '7' }).value).toEqual({
      projectId: 7,
    });
    expect(validateSchema(structureItemParamsSchema, { projectId: 7, itemId: 'x' }).fields).toEqual(
      { itemId: [commonMessages.id.invalid] },
    );
  });
});

describe('createStructureItemSchema', () => {
  const body = { parentId: 3, itemType: 'Floor', name: 'Floor 01', code: 'FL-01' };
  const validate = (changes) => validateSchema(createStructureItemSchema, { ...body, ...changes });

  test('accepts an item and gives it an empty specification list', () => {
    expect(validate()).toEqual({ value: { ...body, specifications: [] }, fields: null });
  });

  test('a missing or null parent means level 1', () => {
    expect(validate({ parentId: null }).value.parentId).toBeNull();
    expect(validate({ parentId: undefined }).value.parentId).toBeNull();
  });

  test.each([0, -1, 1.5, 'abc', 4294967296])('parent %j is refused', (parentId) => {
    expect(validate({ parentId }).fields).toEqual({ parentId: [m.parentId.invalid] });
  });

  test('outer spaces are removed and inner ones become one', () => {
    expect(validate({ name: '  Floor   01 ' }).value.name).toBe('Floor 01');
  });

  test.each(['itemType', 'name', 'code'])('%s is required and at most 60 characters', (field) => {
    const max = item[field];
    expect(validate({ [field]: 'a'.repeat(max) }).fields).toBeNull();
    expect(validate({ [field]: 'a'.repeat(max + 1) }).fields).toEqual({ [field]: [m[field].max] });
    for (const empty of [undefined, null, '', '   ', 5]) {
      expect(validate({ [field]: empty }).fields).toEqual({ [field]: [m[field].required] });
    }
  });

  test('specifications can come with the new item', () => {
    const specifications = [{ name: 'Area', value: '1,200 sq.ft.' }];
    expect(validate({ specifications }).value.specifications).toEqual(specifications);
  });

  test('an unknown field is refused', () => {
    expect(validate({ level: 2 }).fields).toEqual({ level: [commonMessages.unknownField] });
  });
});

describe('updateStructureItemSchema', () => {
  test('takes the three fields and nothing else', () => {
    const body = { itemType: 'Tower', name: 'Tower A', code: 'T-A' };
    expect(validateSchema(updateStructureItemSchema, body)).toEqual({ value: body, fields: null });
    expect(validateSchema(updateStructureItemSchema, { ...body, parentId: 2 }).fields).toEqual({
      parentId: [commonMessages.unknownField],
    });
  });
});

describe('structureSpecificationsSchema', () => {
  const validate = (specifications) =>
    validateSchema(structureSpecificationsSchema, { specifications });
  const row = (name, value = 'x') => ({ name, value });

  test('accepts an empty list, which removes every specification', () => {
    expect(validate([]).fields).toBeNull();
  });

  test('the list is required', () => {
    expect(validateSchema(structureSpecificationsSchema, {}).fields).toEqual({
      specifications: [m.specifications.invalid],
    });
    expect(validate('Area').fields).toEqual({ specifications: [m.specifications.invalid] });
  });

  test(`at most ${specification.perItem} rows`, () => {
    const rows = Array.from({ length: specification.perItem + 1 }, (_, i) => row(`Spec ${i}`));
    expect(validate(rows.slice(0, -1)).fields).toBeNull();
    expect(validate(rows).fields).toEqual({ specifications: [m.specifications.max] });
  });

  test('name and value are required and limited', () => {
    expect(
      validate([row('a'.repeat(specification.name), 'b'.repeat(specification.value))]).fields,
    ).toBeNull();
    expect(
      validate([row('a'.repeat(specification.name + 1), 'b'.repeat(specification.value + 1))])
        .fields,
    ).toEqual({
      'specifications.0.name': [m.specificationName.max],
      'specifications.0.value': [m.specificationValue.max],
    });
    expect(validate([{ name: ' ', value: '' }]).fields).toEqual({
      'specifications.0.name': [m.specificationName.required],
      'specifications.0.value': [m.specificationValue.required],
    });
  });

  test.each([
    ['Area', 'Area'],
    ['Area', 'area'],
    ['Area', ' AREA '],
    ['Área', 'Area'],
  ])('a second "%s" / "%s" is refused on the later row', (first, second) => {
    expect(validate([row(first), row('Type'), row(second)]).fields).toEqual({
      'specifications.2.name': [m.specificationName.taken],
    });
  });

  test('different names are accepted', () => {
    expect(validate([row('Area'), row('Areas'), row('Type')]).fields).toBeNull();
  });
});

describe('moveStructureItemSchema', () => {
  test.each([1, '3', 2000])('position %j is accepted', (position) => {
    expect(validateSchema(moveStructureItemSchema, { position }).fields).toBeNull();
  });

  test.each([undefined, 0, -1, 1.5, 'up', 2001])('position %j is refused', (position) => {
    expect(validateSchema(moveStructureItemSchema, { position }).fields).toEqual({
      position: [m.position.invalid],
    });
  });
});

describe('generateStructureSchema', () => {
  const level = {
    itemType: 'Floor',
    quantity: 3,
    prefix: 'FL',
    numberFormat: 'two_digit',
    startAt: 1,
  };
  const validate = (levels, parentId = null) =>
    validateSchema(generateStructureSchema, { parentId, levels });
  const validateLevel = (changes) => validate([{ ...level, ...changes }]);

  test('accepts one to three levels', () => {
    expect(validate([level]).fields).toBeNull();
    expect(validate([level, level, level], 5).value).toEqual({
      parentId: 5,
      levels: [level, level, level],
    });
  });

  test('every number format is accepted', () => {
    for (const { value } of STRUCTURE_NUMBER_FORMATS) {
      const startAt = value === 'letters' ? 'A' : 1;
      expect(validateLevel({ numberFormat: value, startAt }).fields).toBeNull();
    }
  });

  test.each([
    [undefined, m.levels.invalid],
    [[], m.levels.invalid],
    ['Floor', m.levels.invalid],
    [[level, level, level, level], m.levels.max],
  ])('levels %j are refused', (levels, message) => {
    expect(validate(levels).fields).toEqual({ levels: [message] });
  });

  test(`at most ${generate.maxItems} items in total, counted per parent`, () => {
    // 5 + 5·10 + 5·10·9 = 505; 5 + 5·10 + 5·10·8 = 455.
    const levels = (last) => [
      { ...level, quantity: 5 },
      { ...level, quantity: 10 },
      { ...level, quantity: last },
    ];
    expect(validate(levels(8)).fields).toBeNull();
    expect(validate(levels(9)).fields).toEqual({ levels: [m.levels.tooManyItems] });
  });

  test.each([
    ['itemType', { required: m.itemType.required, max: m.itemType.generateMax }],
    ['prefix', m.prefix],
  ])(`%s is required and at most ${generate.itemType} characters`, (field, messages) => {
    expect(validateLevel({ [field]: 'a'.repeat(54) }).fields).toBeNull();
    expect(validateLevel({ [field]: 'a'.repeat(55) }).fields).toEqual({
      [`levels.0.${field}`]: [messages.max],
    });
    for (const empty of [undefined, '', '  ']) {
      expect(validateLevel({ [field]: empty }).fields).toEqual({
        [`levels.0.${field}`]: [messages.required],
      });
    }
  });

  test.each([undefined, 0, 101, 2.5, 'many'])('quantity %j is refused', (quantity) => {
    expect(validateLevel({ quantity }).fields).toEqual({
      'levels.0.quantity': [m.quantity.invalid],
    });
  });

  test.each([undefined, 'roman', ''])('number format %j is refused', (numberFormat) => {
    expect(validateLevel({ numberFormat }).fields).toMatchObject({
      'levels.0.numberFormat': [m.numberFormat.invalid],
    });
  });

  test.each([0, '0', 9999])('number starting point %j is accepted', (startAt) => {
    expect(validateLevel({ startAt }).fields).toBeNull();
  });

  test.each([undefined, -1, 10000, 1.5, 'A'])('number starting point %j is refused', (startAt) => {
    expect(validateLevel({ startAt }).fields).toEqual({
      'levels.0.startAt': [m.startAt.number],
    });
  });

  test('a letter starting point is made upper case', () => {
    const { value } = validateLevel({ numberFormat: 'letters', startAt: ' b ' });
    expect(value.levels[0].startAt).toBe('B');
  });

  test.each([undefined, 'AB', '1', 'É', 1])('letter starting point %j is refused', (startAt) => {
    expect(validateLevel({ numberFormat: 'letters', startAt }).fields).toEqual({
      'levels.0.startAt': [m.startAt.letter],
    });
  });
});
