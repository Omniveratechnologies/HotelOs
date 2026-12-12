/** Strict positive-amount validator for money-moving endpoints. */
export function isPositiveAmount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0;
}
