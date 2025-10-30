import type { PayrollRun } from '../../core/domain';
import type { PayrollRepository } from '../../core/ports';
import { getStore, persistStore } from '../db/client';

export class PayrollDataRepository implements PayrollRepository {
  async findRecentByEmployeeId(
    employeeId: string,
    limit = 6,
  ): Promise<PayrollRun[]> {
    const { payrollRuns } = getStore();
    return payrollRuns
      .filter((run) => run.employeeId === employeeId)
      .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))
      .slice(0, limit)
      .map((run) => ({
        id: run.id,
        employeeId: run.employeeId,
        periodStart: run.periodStart,
        periodEnd: run.periodEnd,
        grossPay: run.grossPay,
        netPay: run.netPay,
        deductions: JSON.parse(run.deductionsJson),
        generatedAt: run.generatedAt,
      }));
  }

  async create(run: PayrollRun): Promise<void> {
    const store = getStore();
    store.payrollRuns.unshift({
      id: run.id,
      employeeId: run.employeeId,
      periodStart: run.periodStart,
      periodEnd: run.periodEnd,
      grossPay: run.grossPay,
      netPay: run.netPay,
      deductionsJson: JSON.stringify(run.deductions),
      generatedAt: run.generatedAt,
    });
    persistStore(store);
  }

  async findById(id: string): Promise<PayrollRun | undefined> {
    const { payrollRuns } = getStore();
    const run = payrollRuns.find((entry) => entry.id === id);
    if (!run) return undefined;
    return {
      id: run.id,
      employeeId: run.employeeId,
      periodStart: run.periodStart,
      periodEnd: run.periodEnd,
      grossPay: run.grossPay,
      netPay: run.netPay,
      deductions: JSON.parse(run.deductionsJson),
      generatedAt: run.generatedAt,
    };
  }
}
