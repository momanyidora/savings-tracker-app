import { pgTable, uuid, varchar, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { users } from './users';

export const accountStatusEnum = pgEnum('account_status', ['active', 'archived']);

export const savingsAccounts = pgTable('savings_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 120 }).notNull(),
  currencyCode: varchar('currency_code', { length: 3 }).notNull(),
  accountType: varchar('account_type', { length: 40 }).notNull().default('savings'),
  status: accountStatusEnum('status').notNull().default('active'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => ({ userIdx: index('sa_user_idx').on(t.userId) }));
