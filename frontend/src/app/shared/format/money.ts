const WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const CENTS = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** $1,250 or $12.50: cents appear only when there are some. Show it inside a .num element. */
export function formatMoney(amount: number): string {
  return `$${(Number.isInteger(amount) ? WHOLE : CENTS).format(amount)}`;
}
