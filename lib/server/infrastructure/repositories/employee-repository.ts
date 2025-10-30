import type { Employee } from '../../core/domain';
import type { EmployeeRepository } from '../../core/ports';
import { getStore } from '../db/client';

export class EmployeeDataRepository implements EmployeeRepository {
  async findAll(): Promise<Employee[]> {
    const { employees } = getStore();
    return employees
      .map((employee) => ({
        id: employee.id,
        code: employee.code,
        fullName: employee.fullName,
        department: employee.department,
        baseSalary: employee.baseSalary,
        currency: employee.currency as Employee['currency'],
        hireDate: employee.hireDate,
        isActive: employee.isActive,
      }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  async findById(id: string): Promise<Employee | undefined> {
    const { employees } = getStore();
    const employee = employees.find((entry) => entry.id === id);
    if (!employee) return undefined;
    return {
      id: employee.id,
      code: employee.code,
      fullName: employee.fullName,
      department: employee.department,
      baseSalary: employee.baseSalary,
      currency: employee.currency as Employee['currency'],
      hireDate: employee.hireDate,
      isActive: employee.isActive,
    };
  }
}
