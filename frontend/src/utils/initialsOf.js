/** The first letters of the first two words: "Acme Technologies Inc." gives "AT". */
export const initialsOf = (name) =>
  (name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
