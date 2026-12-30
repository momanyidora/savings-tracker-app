import { pgTable, uuid, varchar, bigint, timestamp, index } from 'drizzle-orm/pg-core';
import { savingsGoals } from './goals';
import { financialTransactions } from './transactions';

export const goalAllocations = pgTable('goal_allocations', {
  id: uuid('id').primaryKey().defaultRandom(),
  goalId: uuid('goal_id').notNull().references(() => savingsGoals.id, { onDelete: 'restrict' }),
  transactionId: uuid('transaction_id').notNull().references(() => financialTransactions.id, { onDelete: 'restrict' }),
  amountMinor: bigint('amount_minor', { mode: 'bigint' }).notNull(),
  currencyCode: varchar('currency_code', { length: 3 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => ({
  goalIdx: index('ga_goal_idx').on(t.goalId),
  txnIdx: index('ga_txn_idx').on(t.transactionId),
}));
