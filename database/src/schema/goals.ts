import { pgTable, uuid, varchar, text, bigint, date, pgEnum, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './users';

export const goalStatusEnum = pgEnum('goal_status', ['active', 'paused', 'completed', 'archived']);

export const savingsGoals = pgTable('savings_goals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 120 }).notNull(),
  description: text('description'),
  targetAmountMinor: bigint('target_amount_minor', { mode: 'bigint' }).notNull(),
  currencyCode: varchar('currency_code', { length: 3 }).notNull(),
  targetDate: date('target_date'),
  category: varchar('category', { length: 40 }),
  priority: varchar('priority', { length: 10 }).notNull().default('medium'),
  status: goalStatusEnum('status').notNull().default('active'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (t) => ({ userIdx: index('sg_user_idx').on(t.userId) }));
