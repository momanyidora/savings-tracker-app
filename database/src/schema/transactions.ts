import { pgTable, uuid, varchar, text, timestamp, bigint, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { users } from './users';
import { savingsAccounts } from './accounts';

export const transactionTypeEnum = pgEnum('transaction_type', ['deposit', 'withdrawal', 'transfer', 'adjustment', 'reversal']);
export const transactionStatusEnum = pgEnum('transaction_status', ['posted', 'reversed']);

export const financialTransactions = pgTable('financial_transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: transactionTypeEnum('type').notNull(),
  status: transactionStatusEnum('status').notNull().default('posted'),
  description: text('description'),
  occurredAt: timestamp('occurred_at').notNull().defaultNow(),
  idempotencyKey: varchar('idempotency_key', { length: 128 }),
  reversesTransactionId: uuid('reverses_transaction_id'),
  reversedByTransactionId: uuid('reversed_by_transaction_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => ({
  userIdx: index('ft_user_idx').on(t.userId),
  userOccurredIdx: index('ft_user_occurred_idx').on(t.userId, t.occurredAt),
  idemIdx: uniqueIndex('ft_user_idem_idx').on(t.userId, t.idempotencyKey),
}));

export const accountEntries = pgTable('account_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  transactionId: uuid('transaction_id').notNull().references(() => financialTransactions.id, { onDelete: 'restrict' }),
  accountId: uuid('account_id').notNull().references(() => savingsAccounts.id, { onDelete: 'restrict' }),
  amountMinor: bigint('amount_minor', { mode: 'bigint' }).notNull(),
  currencyCode: varchar('currency_code', { length: 3 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => ({
  txnIdx: index('ae_txn_idx').on(t.transactionId),
  acctIdx: index('ae_acct_idx').on(t.accountId),
}));
