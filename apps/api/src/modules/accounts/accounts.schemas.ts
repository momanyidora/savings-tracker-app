import { z } from 'zod';

const accountType = z.enum(['cash', 'bank', 'mobile_money', 'savings', 'foreign', 'other']);
export const createAccountSchema = z.object({
  name: z.string().trim().min(1, 'Name required').max(120),
  currencyCode: z.string().length(3).transform((value) => value.toUpperCase()),
  accountType: accountType.default('savings'),
  openingBalance: z.string().regex(/^\d+(\.\d{1,4})?$/).default('0'),
});
export const updateAccountSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  accountType: accountType.optional(),
  status: z.enum(['active', 'archived']).optional(),
}).refine((value) => Object.keys(value).length > 0, 'Provide at least one field');
