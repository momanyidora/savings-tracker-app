import { z } from 'zod';

const decimalAmount = z.string().regex(/^\d+(\.\d{1,4})?$/, 'Invalid amount');

export const depositSchema = z.object({
  accountId: z.string().uuid(), amount: decimalAmount,
  description: z.string().max(500).optional(), occurredAt: z.string().datetime().optional(),
  goalId: z.string().uuid().optional(),
});
export const withdrawalSchema = z.object({
  accountId: z.string().uuid(), amount: decimalAmount,
  description: z.string().max(500).optional(), occurredAt: z.string().datetime().optional(),
  goalId: z.string().uuid().optional(),
});
export const transferSchema = z.object({
  fromAccountId: z.string().uuid(), toAccountId: z.string().uuid(), amount: decimalAmount,
  description: z.string().max(500).optional(), occurredAt: z.string().datetime().optional(),
}).refine((value) => value.fromAccountId !== value.toAccountId, {
  message: 'Source and destination accounts must differ',
});
export const allocationSchema = z.object({
  goalId: z.string().uuid(), transactionId: z.string().uuid(), amount: decimalAmount,
});
export const listTransactionsSchema = z.object({
  accountId: z.string().uuid().optional(), goalId: z.string().uuid().optional(),
  type: z.enum(['deposit', 'withdrawal', 'transfer', 'adjustment', 'reversal']).optional(),
  from: z.string().datetime().optional(), to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
