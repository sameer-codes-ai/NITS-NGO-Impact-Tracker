const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function toPaise(value: number | string): number {
  return Math.round(Number(value) * 100);
}

export function formatINR(value: number | string): string {
  return inr.format(Number(value));
}
