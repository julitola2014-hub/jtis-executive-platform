import { relations } from 'drizzle-orm';
import {
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// Authenticated institutional users (keyed by Firebase Auth UID)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name'),
  role: text('role').default('Staff'),
  department: text('department'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Unified JSONB persistence stores mirroring all server/data/*.json registries
export const institutionalStores = pgTable('institutional_stores', {
  storeKey: text('store_key').primaryKey(),
  payload: jsonb('payload').notNull(),
  recordCount: integer('record_count').notNull().default(0),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Normalized queryable table for HOD & departmental operational reports
export const schoolReports = pgTable('school_reports', {
  id: serial('id').primaryKey(),
  reportId: text('report_id').notNull().unique(),
  reportType: text('report_type').notNull(),
  department: text('department').notNull(),
  submittedBy: text('submitted_by').notNull(),
  userId: integer('user_id').references(() => users.id),
  status: text('status').notNull().default('Pending'),
  reportDate: text('report_date').notNull(),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Normalized queryable table for departmental budget & expense vouchers
export const budgetVouchers = pgTable('budget_vouchers', {
  id: serial('id').primaryKey(),
  voucherId: text('voucher_id').notNull().unique(),
  code: text('code').notNull(),
  department: text('department').notNull(),
  submittedBy: text('submitted_by').notNull(),
  userId: integer('user_id').references(() => users.id),
  amount: numeric('amount', { precision: 14, scale: 2 }).notNull().default('0'),
  status: text('status').notNull().default('PENDING'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Normalized queryable table for accountability issues & escalations
export const accountabilityIssues = pgTable('accountability_issues', {
  id: serial('id').primaryKey(),
  issueId: text('issue_id').notNull().unique(),
  code: text('code').notNull(),
  department: text('department').notNull(),
  priority: text('priority').notNull().default('Medium'),
  status: text('status').notNull().default('Open'),
  userId: integer('user_id').references(() => users.id),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  reports: many(schoolReports),
  vouchers: many(budgetVouchers),
  issues: many(accountabilityIssues),
}));

export const schoolReportsRelations = relations(schoolReports, ({ one }) => ({
  author: one(users, {
    fields: [schoolReports.userId],
    references: [users.id],
  }),
}));

export const budgetVouchersRelations = relations(budgetVouchers, ({ one }) => ({
  requester: one(users, {
    fields: [budgetVouchers.userId],
    references: [users.id],
  }),
}));

export const accountabilityIssuesRelations = relations(accountabilityIssues, ({ one }) => ({
  reporter: one(users, {
    fields: [accountabilityIssues.userId],
    references: [users.id],
  }),
}));
