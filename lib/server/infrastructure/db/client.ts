import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { hashSync } from 'bcryptjs';
import {
  employees as employeesTable,
  payrollRuns as payrollRunsTable,
  users as usersTable,
} from './schema';

const DEFAULT_STORE_NAME = 'payroll-data.json';

type EmployeeRow = typeof employeesTable.$inferSelect;
type UserRow = typeof usersTable.$inferSelect;
type PayrollRunRow = typeof payrollRunsTable.$inferSelect;

type DataStore = {
  employees: EmployeeRow[];
  users: UserRow[];
  payrollRuns: PayrollRunRow[];
};

const masterEmployees: EmployeeRow[] = [
  {
    id: 'emp-001',
    code: 'E001',
    fullName: 'Alice Nakamura',
    department: 'Engineering',
    baseSalary: 9200,
    currency: 'USD',
    hireDate: '2021-03-15',
    isActive: true,
  },
  {
    id: 'emp-002',
    code: 'E002',
    fullName: 'Brandon Silva',
    department: 'Finance',
    baseSalary: 7800,
    currency: 'USD',
    hireDate: '2019-07-01',
    isActive: true,
  },
  {
    id: 'emp-003',
    code: 'E003',
    fullName: 'Chihiro Watanabe',
    department: 'People Operations',
    baseSalary: 6500,
    currency: 'JPY',
    hireDate: '2020-11-20',
    isActive: true,
  },
  {
    id: 'emp-004',
    code: 'E004',
    fullName: 'Daniela Rossi',
    department: 'Design',
    baseSalary: 7100,
    currency: 'EUR',
    hireDate: '2022-04-10',
    isActive: true,
  },
  {
    id: 'emp-005',
    code: 'E005',
    fullName: 'Ethan Morales',
    department: 'Sales',
    baseSalary: 6800,
    currency: 'USD',
    hireDate: '2018-09-05',
    isActive: false,
  },
];

const defaultData = (): DataStore => ({
  employees: masterEmployees,
  users: [
    {
      id: randomUUID(),
      loginId: 'admin',
      passwordHash: hashSync('password123', 10),
      displayName: 'Payroll Administrator',
      role: 'payroll_admin',
    },
  ],
  payrollRuns: [],
});

let store: DataStore | null = null;

function resolveStorePath() {
  const configured = process.env.PAYROLL_STORE_PATH;
  if (configured) {
    return configured;
  }
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, DEFAULT_STORE_NAME);
}

function loadFromFile(filePath: string): DataStore | null {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DataStore>;
    if (!parsed.employees || !parsed.users || !parsed.payrollRuns) {
      return null;
    }
    return {
      employees: parsed.employees,
      users: parsed.users,
      payrollRuns: parsed.payrollRuns,
    };
  } catch {
    return null;
  }
}

const storePath = resolveStorePath();

function initializeStore(): DataStore {
  const loaded = loadFromFile(storePath);
  if (loaded) {
    return loaded;
  }

  const fresh = defaultData();
  persistStore(fresh);
  return fresh;
}

export function getStore(): DataStore {
  if (!store) {
    store = initializeStore();
  }
  return store;
}

export function persistStore(currentStore: DataStore = getStore()) {
  fs.writeFileSync(storePath, JSON.stringify(currentStore, null, 2), 'utf-8');
}
