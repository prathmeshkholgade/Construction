import {
  formatSequenceNumber,
  formatWbsId,
  generatedItem,
  generatedNumber,
  generateTotal,
  toLetters,
} from '../index.js';

test.each([
  [1, '01'],
  [9, '09'],
  [99, '99'],
  [100, '100'],
  [1234, '1234'],
])('sequence number %i is shown as %s', (number, text) => {
  expect(formatSequenceNumber(number)).toBe(text);
});

test('the WBS ID adds one number per level', () => {
  expect(formatWbsId('PRJ-001')).toBe('WBS-PRJ-001');
  expect(formatWbsId('PRJ-001', [1, 3])).toBe('WBS-PRJ-001.01.03');
  expect(formatWbsId('PRJ-1000', [100, 2, 15])).toBe('WBS-PRJ-1000.100.02.15');
});

test.each([
  [1, 'A'],
  [26, 'Z'],
  [27, 'AA'],
  [28, 'AB'],
  [52, 'AZ'],
  [53, 'BA'],
  [702, 'ZZ'],
  [703, 'AAA'],
])('letters for %i are %s', (number, letters) => {
  expect(toLetters(number)).toBe(letters);
});

test('two-digit numbers start at the starting point and grow past 99', () => {
  expect(generatedNumber('two_digit', 1, 0)).toBe('01');
  expect(generatedNumber('two_digit', 0, 0)).toBe('00');
  expect(generatedNumber('two_digit', 98, 2)).toBe('100');
  // The largest number Generate can make: 9999 + 99 has 5 characters.
  expect(generatedNumber('two_digit', 9999, 99)).toBe('10098');
});

test('letters start at the starting letter and go on after Z', () => {
  expect(generatedNumber('letters', 'A', 0)).toBe('A');
  expect(generatedNumber('letters', 'Y', 2)).toBe('AA');
  expect(generatedNumber('letters', 'Z', 99)).toBe('DU');
});

test('a generated item gets "<item type> <number>" and "<prefix>-<number>"', () => {
  const level = { itemType: 'Floor', prefix: 'FL', numberFormat: 'two_digit', startAt: 1 };
  expect(generatedItem(level, 2)).toEqual({ itemType: 'Floor', name: 'Floor 03', code: 'FL-03' });
  expect(generatedItem({ ...level, numberFormat: 'letters', startAt: 'A' }, 1)).toEqual({
    itemType: 'Floor',
    name: 'Floor B',
    code: 'FL-B',
  });
});

test('the longest generated name and code fit in 60 characters', () => {
  const level = {
    itemType: 'a'.repeat(54),
    prefix: 'b'.repeat(54),
    numberFormat: 'two_digit',
    startAt: 9999,
  };
  const { name, code } = generatedItem(level, 99);
  expect(name).toHaveLength(60);
  expect(code).toHaveLength(60);
});

test('the quantity is per parent', () => {
  expect(generateTotal([{ quantity: 4 }])).toBe(4);
  expect(generateTotal([{ quantity: 4 }, { quantity: 3 }, { quantity: 5 }])).toBe(76);
});
