const minorUnits: Record<string, number> = { JPY: 0, UGX: 0 };

export function minorToNumber(minor: string, currency = 'USD'): number {
  return Number(minor) / 10 ** (minorUnits[currency] ?? 2);
}

export function formatMinor(minor: string, currency: string): string {
  const decimals = minorUnits[currency] ?? 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals,
    }).format(minorToNumber(minor, currency));
  } catch {
    return `${currency} ${minorToNumber(minor, currency).toFixed(decimals)}`;
  }
}

export function approximate(value: string): string {
  return `≈ ${value}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function relativeTime(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : formatDate(iso);
}
