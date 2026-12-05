import { formatAmount } from '../formatAmount.js';
import { formatDate } from '../formatDate.js';

test.each([
  ['2026-10-01', '01 Oct 2026'],
  ['2028-12-31', '31 Dec 2028'],
  ['', ''],
  [null, ''],
  ['01/10/2026', ''],
])('formatDate(%j) is %j', (value, expected) => {
  expect(formatDate(value)).toBe(expected);
});

test.each([
  ['250000000', '25,00,00,000'],
  ['999', '999'],
  ['1000.5', '1,000.5'],
  ['9999999999999.99', '99,99,99,99,99,999.99'],
  ['99999999999999999999', '9,99,99,99,99,99,99,99,99,999'],
  ['', ''],
  ['-5', '-5'],
  ['abc', 'abc'],
])('formatAmount(%j) is %j', (value, expected) => {
  expect(formatAmount(value)).toBe(expected);
});
