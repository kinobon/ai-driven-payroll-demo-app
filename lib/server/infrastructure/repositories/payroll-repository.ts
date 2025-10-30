import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { desc, eq } from 'drizzle-orm';
import type { PayrollDeduction, PayrollRun } from '../../core/domain';
import type { PayrollRepository } from '../../core/ports';
import type * as schema from '../db/schema';
import { payrollRuns } from '../db/schema';

type Database = BetterSQLite3Database<typeof schema>;

export class DrizzlePayrollRepository implements PayrollRepository {
  constructor(private readonly db: Database) {}

  async findRecentByEmployeeId(
    employeeId: string,
    limit = 6,
  ): Promise<PayrollRun[]> {
    const rows = this.db
      .select()
      .from(payrollRuns)
      .where(eq(payrollRuns.employeeId, employeeId))
      .orderBy(desc(payrollRuns.generatedAt))
      .limit(limit)
      .all();

    return rows.map(mapPayrollRow);
  }

  async create(run: PayrollRun): Promise<void> {
    this.db
      .insert(payrollRuns)
      .values({
        id: run.id,
        employeeId: run.employeeId,
        periodStart: run.periodStart,
        periodEnd: run.periodEnd,
        grossPay: run.grossPay,
        netPay: run.netPay,
        deductionsJson: JSON.stringify(run.deductions),
        generatedAt: run.generatedAt,
      })
      .run();
  }

  async findById(id: string): Promise<PayrollRun | undefined> {
    const row = this.db
      .select()
      .from(payrollRuns)
      .where(eq(payrollRuns.id, id))
      .get();
    return row ? mapPayrollRow(row) : undefined;
  }
}

function mapPayrollRow(row: typeof payrollRuns.$inferSelect): PayrollRun {
  return {
    id: row.id,
    employeeId: row.employeeId,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    grossPay: row.grossPay,
    netPay: row.netPay,
    deductions: JSON.parse(row.deductionsJson) as PayrollDeduction[],
    generatedAt: row.generatedAt,
  };
}
