export const MINOR_UNITS: Record<string, number> = {
  USD: 2, EUR: 2, GBP: 2, KES: 2, UGX: 0, TZS: 2, ZAR: 2, NGN: 2, INR: 2, JPY: 0,
};

/** Convert an exact decimal string (or finite number) into integer minor units. */
export function toMinor(amount: string | number, currency: string): bigint {
  const decimals = MINOR_UNITS[currency] ?? 2;
  const value = typeof amount === 'number' ? String(amount) : amount.trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) throw new Error(`Invalid amount: ${amount}`);
  const [, sign, whole, fraction = ''] = match;
  if (fraction.length > decimals) throw new Error(`Too many decimal places for ${currency}`);
  const base = 10n ** BigInt(decimals);
  const fractionalMinor = decimals === 0 ? 0n : BigInt(fraction.padEnd(decimals, '0') || '0');
  const minor = BigInt(whole) * base + fractionalMinor;
  return sign ? -minor : minor;
}

export function fromMinor(minor: bigint, currency: string): string {
  const decimals = MINOR_UNITS[currency] ?? 2;
  const negative = minor < 0n;
  const absolute = negative ? -minor : minor;
  const base = 10n ** BigInt(decimals);
  const whole = absolute / base;
  const fraction = decimals ? `.${(absolute % base).toString().padStart(decimals, '0')}` : '';
  return `${negative ? '-' : ''}${whole}${fraction}`;
}

export function formatMoney(minor: bigint, currency: string): string {
  const decimals = MINOR_UNITS[currency] ?? 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals,
    }).format(Number(fromMinor(minor, currency)));
  } catch {
    return `${currency} ${fromMinor(minor, currency)}`;
  }
}
