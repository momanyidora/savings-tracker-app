import { z } from 'zod';
const amount = z.string().regex(/^\d+(\.\d{1,4})?$/);
export const createGoalSchema = z.object({
  name: z.string().trim().min(1).max(120), description: z.string().max(500).optional(), targetAmount: amount,
  currencyCode: z.string().length(3).transform((value) => value.toUpperCase()),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), category: z.string().max(40).optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});
export const updateGoalSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(), description: z.string().max(500).nullable().optional(),
  targetAmount: amount.optional(), targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  category: z.string().max(40).nullable().optional(), priority: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['active', 'paused', 'completed', 'archived']).optional(),
}).refine((value) => Object.keys(value).length > 0, 'Provide at least one field');
