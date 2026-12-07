/** The dash shown for an empty value (figma.md, "States without a Figma frame"). */
export const EMPTY_VALUE = '—';

/** True for null, undefined and text with nothing but spaces. */
export function isEmptyValue(value) {
  return value === null || value === undefined || (typeof value === 'string' && !value.trim());
}

export const orDash = (value) => (isEmptyValue(value) ? EMPTY_VALUE : value);
