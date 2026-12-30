import { z } from 'zod';

const password = z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password too long')
  .regex(/[a-zA-Z]/, 'Password must contain a letter').regex(/[0-9]/, 'Password must contain a number');

export const registerSchema = z.object({
  email: z.string().email('Invalid email').max(255).toLowerCase(),
  password,
  displayCurrency: z.string().length(3).toUpperCase().optional().default('USD'),
});
export const loginSchema = z.object({ email: z.string().email().max(255).toLowerCase(), password: z.string().min(1).max(128) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });
export const updatePreferencesSchema = z.object({ displayCurrency: z.string().length(3).toUpperCase() });
