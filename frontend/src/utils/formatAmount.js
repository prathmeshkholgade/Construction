const format = new Intl.NumberFormat('en-IN');

/** '250000000.50' becomes '25,00,00,000.50', exactly. Text that is not an amount stays as it is. */
export function formatAmount(value) {
  const match = /^(\d+)(\.\d*)?$/.exec(value);
  return match ? `${format.format(BigInt(match[1]))}${match[2] ?? ''}` : value;
}
