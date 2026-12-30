import { boolean, index, integer, pgEnum, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { users } from './users';
import { savingsGoals } from './goals';

export const notificationTypeEnum = pgEnum('notification_type', ['goal_deadline', 'milestone', 'streak', 'reminder', 'system']);
export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: notificationTypeEnum('type').notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  message: text('message').notNull(),
  readAt: timestamp('read_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({ userIdx: index('notif_user_idx').on(table.userId, table.readAt) }));

export const reminderFrequencyEnum = pgEnum('reminder_frequency', ['daily', 'weekly', 'monthly']);
export const reminders = pgTable('reminders', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  goalId: uuid('goal_id').references(() => savingsGoals.id, { onDelete: 'cascade' }),
  frequency: reminderFrequencyEnum('frequency').notNull(),
  hourOfDay: integer('hour_of_day').notNull().default(9),
  dayOfWeek: integer('day_of_week'),
  dayOfMonth: integer('day_of_month'),
  enabled: boolean('enabled').notNull().default(true),
  lastTriggeredAt: timestamp('last_triggered_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({ userIdx: index('rem_user_idx').on(table.userId, table.enabled) }));
