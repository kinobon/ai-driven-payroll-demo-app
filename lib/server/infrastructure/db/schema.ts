import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const employees = sqliteTable('employees', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  fullName: text('full_name').notNull(),
  department: text('department').notNull(),
  baseSalary: real('base_salary').notNull(),
  currency: text('currency').notNull(),
  hireDate: text('hire_date').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull(),
});

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  loginId: text('login_id').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull(),
});

export const payrollRuns = sqliteTable('payroll_runs', {
  id: text('id').primaryKey(),
  employeeId: text('employee_id')
    .notNull()
    .references(() => employees.id),
  periodStart: text('period_start').notNull(),
  periodEnd: text('period_end').notNull(),
  grossPay: real('gross_pay').notNull(),
  netPay: real('net_pay').notNull(),
  deductionsJson: text('deductions_json').notNull(),
  generatedAt: text('generated_at').notNull(),
});
