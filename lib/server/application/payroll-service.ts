import { randomUUID } from 'node:crypto';
import type { EmployeeRepository, PayrollRepository } from '../core/ports';
import type { PayrollRun } from '../core/domain';

export interface PayrollGenerationInput {
  employeeId: string;
  periodStart: string;
  periodEnd: string;
}

export class PayrollService {
  constructor(
    private readonly employeeRepository: EmployeeRepository,
    private readonly payrollRepository: PayrollRepository,
  ) {}

  async listRecentByEmployee(employeeId: string, limit = 6) {
    return this.payrollRepository.findRecentByEmployeeId(employeeId, limit);
  }

  async runPayroll({
    employeeId,
    periodStart,
    periodEnd,
  }: PayrollGenerationInput): Promise<PayrollRun> {
    const employee = await this.employeeRepository.findById(employeeId);
    if (!employee || !employee.isActive) {
      throw new Error('Employee not found or inactive');
    }

    const grossPay = employee.baseSalary;
    const taxDeduction = Math.round(grossPay * 0.24 * 100) / 100;
    const healthInsurance = Math.round(grossPay * 0.06 * 100) / 100;
    const netPay =
      Math.round((grossPay - taxDeduction - healthInsurance) * 100) / 100;

    const payrollRun: PayrollRun = {
      id: randomUUID(),
      employeeId: employee.id,
      periodStart,
      periodEnd,
      grossPay,
      deductions: [
        { name: 'Federal & State Tax', amount: taxDeduction },
        { name: 'Health Insurance', amount: healthInsurance },
      ],
      netPay,
      generatedAt: new Date().toISOString(),
    };

    await this.payrollRepository.create(payrollRun);

    return payrollRun;
  }
}
