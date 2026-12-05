// Project Structure module (docs/modules/project-structure/README.md and db.md).
// Kept in its own file so it merges cleanly with other modules' shared changes.

export const PROJECT_STRUCTURE_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
];

/** Number formats of Generate. Not stored: they only shape the generated names and codes. */
export const STRUCTURE_NUMBER_FORMATS = [
  { value: 'two_digit', label: '01, 02, 03…' },
  { value: 'letters', label: 'A, B, C…' },
];

/** Depth of the deepest structure item (DEC-031). The project itself is shown as level 0. */
export const STRUCTURE_MAX_LEVEL = 3;

// Lengths match the columns; migrations repeat them as literals.
export const PROJECT_STRUCTURE_LIMITS = {
  item: { itemType: 60, name: 60, code: 60 },
  // Generate builds "<item type> <number>" and "<prefix>-<number>"; a number has at most 5
  // characters (9999 + 100), so both inputs stop at 54 to keep the result within 60.
  generate: {
    itemType: 54,
    prefix: 54,
    maxQuantity: 100,
    maxStartNumber: 9999,
    maxItems: 500,
  },
  maxItemsPerProject: 2000,
  specification: { name: 60, value: 100, perItem: 20 },
};
