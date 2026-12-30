import { pgTable, varchar, integer, boolean } from 'drizzle-orm/pg-core';

export const currencies = pgTable('currencies', {
  code: varchar('code', { length: 3 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  symbol: varchar('symbol', { length: 10 }).notNull(),
  decimalPlaces: integer('decimal_places').notNull().default(2),
  isActive: boolean('is_active').notNull().default(true),
});
