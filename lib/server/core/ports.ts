import {
  Employee,
  EmployeeId,
  PayrollRun,
  PayrollRunId,
  UserAccount,
} from './domain';

export interface EmployeeRepository {
  findAll(): Promise<Employee[]>;
  findById(id: EmployeeId): Promise<Employee | undefined>;
}

export interface PayrollRepository {
  findRecentByEmployeeId(
    employeeId: EmployeeId,
    limit?: number,
  ): Promise<PayrollRun[]>;
  create(run: PayrollRun): Promise<void>;
  findById(id: PayrollRunId): Promise<PayrollRun | undefined>;
}

export interface UserRepository {
  findByLoginId(loginId: string): Promise<UserAccount | undefined>;
}
