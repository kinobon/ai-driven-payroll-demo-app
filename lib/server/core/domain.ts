export type EmployeeId = string;
export type UserId = string;
export type PayrollRunId = string;

export interface Employee {
  id: EmployeeId;
  code: string;
  fullName: string;
  department: string;
  baseSalary: number;
  currency: 'USD' | 'EUR' | 'JPY';
  hireDate: string; // ISO8601 date string
  isActive: boolean;
}

export interface PayrollComponent {
  name: string;
  amount: number;
}

export interface PayrollRun {
  id: PayrollRunId;
  employeeId: EmployeeId;
  periodStart: string;
  periodEnd: string;
  grossPay: number;
  deductions: PayrollDeduction[];
  netPay: number;
  generatedAt: string;
}

export type PayrollDeduction = PayrollComponent;

export interface UserAccount {
  id: UserId;
  loginId: string;
  passwordHash: string;
  displayName: string;
  role: 'payroll_admin' | 'viewer';
}

export interface AuthTokenPayload {
  sub: UserId;
  loginId: string;
  role: UserAccount['role'];
  displayName: string;
}
