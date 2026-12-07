// Project Structure module: numbers and WBS IDs, computed the same way by the API and the browser
// (docs/modules/project-structure/README.md, "WBS ID" and "Generate").

/** A sequence number with at least two digits: 1 -> "01", 99 -> "99", 100 -> "100". */
export const formatSequenceNumber = (sequenceNumber) => String(sequenceNumber).padStart(2, '0');

/** "WBS-PRJ-001", then one number per level: "WBS-PRJ-001.01.03". */
export const formatWbsId = (projectCode, sequenceNumbers = []) =>
  [`WBS-${projectCode}`, ...sequenceNumbers.map(formatSequenceNumber)].join('.');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** 1 -> "A", 26 -> "Z", 27 -> "AA", 28 -> "AB" (spreadsheet columns). */
export const toLetters = (number) => {
  let rest = number;
  let letters = '';
  while (rest > 0) {
    const index = (rest - 1) % ALPHABET.length;
    letters = ALPHABET[index] + letters;
    rest = (rest - index - 1) / ALPHABET.length;
  }
  return letters;
};

/**
 * The number of the index-th generated item (index 0 is the first) of one Generate level.
 * two_digit: startAt is 0 to 9999 -> "00", "01" … "100". letters: startAt is "A" to "Z" -> "A", "B" … "AA".
 */
export const generatedNumber = (numberFormat, startAt, index) =>
  numberFormat === 'letters'
    ? toLetters(ALPHABET.indexOf(startAt) + 1 + index)
    : formatSequenceNumber(startAt + index);

/** Name and code of a generated item: "Floor 01" and "FL-01". */
export const generatedItem = ({ itemType, prefix, numberFormat, startAt }, index) => {
  const number = generatedNumber(numberFormat, startAt, index);
  return { itemType, name: `${itemType} ${number}`, code: `${prefix}-${number}` };
};

/** Items one Generate creates: the quantity is per parent, so 4, 3 and 5 make 4 + 12 + 60 = 76. */
export const generateTotal = (levels) => {
  let total = 0;
  let perLevel = 1;
  for (const { quantity } of levels) {
    perLevel *= quantity;
    total += perLevel;
  }
  return total;
};
