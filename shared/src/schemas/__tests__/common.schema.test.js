import Joi from 'joi';
import {
  commonMessages as m,
  idParamsSchema,
  LIMITS,
  paginationQuerySchema,
  validateSchema,
} from '../../index.js';

describe('paginationQuerySchema', () => {
  test('applies defaults', () => {
    expect(validateSchema(paginationQuerySchema, {})).toEqual({
      value: { page: 1, pageSize: LIMITS.pagination.defaultPageSize },
      fields: null,
    });
  });

  test('converts query strings and accepts the maximum page size', () => {
    const max = LIMITS.pagination.maxPageSize;
    const { value } = validateSchema(paginationQuerySchema, { page: '2', pageSize: String(max) });
    expect(value).toEqual({ page: 2, pageSize: max });
  });

  test.each([
    ['page', '0', m.page.invalid],
    ['page', '1.5', m.page.invalid],
    ['page', 'abc', m.page.invalid],
    ['page', '', m.page.invalid],
    ['pageSize', '0', m.pageSize.invalid],
    ['pageSize', '2.5', m.pageSize.invalid],
    ['pageSize', 'abc', m.pageSize.invalid],
    ['pageSize', String(LIMITS.pagination.maxPageSize + 1), m.pageSize.invalid],
  ])('rejects %s=%j with the shared message', (field, bad, message) => {
    expect(validateSchema(paginationQuerySchema, { [field]: bad }).fields).toEqual({
      [field]: [message],
    });
  });

  test('rejects unknown keys', () => {
    expect(validateSchema(paginationQuerySchema, { extra: 1 }).fields).toEqual({
      extra: [m.unknownField],
    });
  });
});

describe('idParamsSchema', () => {
  test.each(['1', String(LIMITS.id.max)])('accepts %s', (id) => {
    expect(validateSchema(idParamsSchema, { id }).value).toEqual({ id: Number(id) });
  });

  test.each([undefined, '', '0', '-1', '1.5', 'abc', String(LIMITS.id.max + 1)])(
    'rejects %j',
    (id) => {
      expect(validateSchema(idParamsSchema, { id }).fields).toEqual({ id: [m.id.invalid] });
    },
  );
});

test('validateSchema reports every failing field with a dotted path', () => {
  const required = Joi.string().required().messages({ '*': 'needed' });
  const schema = Joi.object({ name: required, address: Joi.object({ city: required }) });
  expect(validateSchema(schema, { address: { city: '' } }).fields).toEqual({
    name: ['needed'],
    'address.city': ['needed'],
  });
});
