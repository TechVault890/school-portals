export interface Currency {
  code: string;
  minorUnits: number;
}

export const KES: Currency = { code: 'KES', minorUnits: 100 };

export function assertIntegerCents(cents: number): void {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError('Amounts must be safe integer cents.');
  }
}

export function formatCents(
  cents: number,
  currency: Currency = KES,
  locale = 'en-KE',
): string {
  assertIntegerCents(cents);
  const major = cents / currency.minorUnits;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency.code,
    minimumFractionDigits: 2,
  }).format(major);
}

export function toCents(major: string | number, currency: Currency = KES): number {
  const value = typeof major === 'number' ? major : Number(major);
  if (!Number.isFinite(value)) {
    throw new RangeError('Amount is not a finite number.');
  }
  return Math.round(value * currency.minorUnits);
}

export function sumCents(values: number[]): number {
  return values.reduce((total, cents) => {
    assertIntegerCents(cents);
    return total + cents;
  }, 0);
}