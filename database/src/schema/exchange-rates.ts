import { index, numeric, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const exchangeRates = pgTable('exchange_rates', {
  id: uuid('id').primaryKey().defaultRandom(),
  baseCurrency: varchar('base_currency', { length: 3 }).notNull(),
  quoteCurrency: varchar('quote_currency', { length: 3 }).notNull(),
  rate: numeric('rate', { precision: 18, scale: 8 }).notNull(),
  source: varchar('source', { length: 40 }).notNull().default('manual'),
  fetchedAt: timestamp('fetched_at').notNull().defaultNow(),
}, (table) => ({ pairIdx: index('fx_pair_idx').on(table.baseCurrency, table.quoteCurrency, table.fetchedAt) }));
