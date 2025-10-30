import type { Employee } from '../core/domain';
import type { EmployeeRepository } from '../core/ports';

export class EmployeeService {
  constructor(private readonly employeeRepository: EmployeeRepository) {}

  listAll(): Promise<Employee[]> {
    return this.employeeRepository.findAll();
  }
}
