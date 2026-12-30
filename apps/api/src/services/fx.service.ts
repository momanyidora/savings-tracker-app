import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../../../database/src/db';
import { currencies, exchangeRates } from '../../../../database/src/schema';

export async function convertMinor(amountMinor: bigint, from: string, to: string) {
  if (from === to) return { amountMinor, rate: '1', fetchedAt: new Date(), source: 'identity' };
  const [row] = await db.select().from(exchangeRates).where(and(
    eq(exchangeRates.baseCurrency, from), eq(exchangeRates.quoteCurrency, to),
  )).orderBy(desc(exchangeRates.fetchedAt)).limit(1);
  if (!row) return null;
  const [fromCurrency, toCurrency] = await Promise.all([
    db.select({ decimals: currencies.decimalPlaces }).from(currencies).where(eq(currencies.code, from)).then((rows) => rows[0]),
    db.select({ decimals: currencies.decimalPlaces }).from(currencies).where(eq(currencies.code, to)).then((rows) => rows[0]),
  ]);
  const fromDecimals = fromCurrency?.decimals ?? 2;
  const toDecimals = toCurrency?.decimals ?? 2;
  const [whole, fraction = ''] = row.rate.split('.');
  const rateScale = 100_000_000n;
  const scaledRate = BigInt(whole) * rateScale + BigInt(fraction.padEnd(8, '0').slice(0, 8) || '0');
  const numerator = amountMinor * scaledRate * 10n ** BigInt(toDecimals);
  const denominator = 10n ** BigInt(fromDecimals) * rateScale;
  const sign = numerator < 0n ? -1n : 1n;
  const absolute = numerator < 0n ? -numerator : numerator;
  const converted = sign * ((absolute + denominator / 2n) / denominator);
  return { amountMinor: converted, rate: row.rate, fetchedAt: row.fetchedAt, source: row.source };
}

export async function listLatestRates(base: string) {
  const rows = await db.select({
    quoteCurrency: exchangeRates.quoteCurrency,
    rate: exchangeRates.rate,
    fetchedAt: exchangeRates.fetchedAt,
    source: exchangeRates.source,
    rank: sql<number>`ROW_NUMBER() OVER (PARTITION BY ${exchangeRates.quoteCurrency} ORDER BY ${exchangeRates.fetchedAt} DESC)`,
  }).from(exchangeRates).where(eq(exchangeRates.baseCurrency, base));
  return rows.filter((row) => row.rank === 1).map(({ rank: _rank, ...row }) => row);
}

export async function upsertRate(input: { baseCurrency: string; quoteCurrency: string; rate: string; source?: string }) {
  const [base, quote] = await Promise.all([
    db.select().from(currencies).where(eq(currencies.code, input.baseCurrency)).then((rows) => rows[0]),
    db.select().from(currencies).where(eq(currencies.code, input.quoteCurrency)).then((rows) => rows[0]),
  ]);
  if (!base || !quote) throw new Error('UNKNOWN_CURRENCY');
  if (input.baseCurrency === input.quoteCurrency) throw new Error('SAME_CURRENCY');
  const [row] = await db.insert(exchangeRates).values({ baseCurrency: input.baseCurrency, quoteCurrency: input.quoteCurrency,
    rate: input.rate, source: input.source ?? 'manual' }).returning();
  return row;
}
