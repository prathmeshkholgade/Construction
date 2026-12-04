// Numeric limits used by schemas. Migrations use the same numbers for column lengths.
export const LIMITS = {
  pagination: { defaultPageSize: 20, maxPageSize: 100 },
  id: { max: 4294967295 }, // INT UNSIGNED
};
