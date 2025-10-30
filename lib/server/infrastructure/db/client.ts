import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { hashSync } from 'bcryptjs';
import * as schema from './schema';

const DEFAULT_DB_NAME = 'payroll.sqlite';

type Schema = typeof schema;

type SqliteInstance = ReturnType<typeof createSqliteInstance>;

let sqliteInstance: SqliteInstance | null = null;
let drizzleDb: BetterSQLite3Database<Schema> | null = null;
let initialized = false;

const masterEmployees = [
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
] as const;

function resolveDatabasePath() {
  const configured = process.env.PAYROLL_DB_PATH;
  if (configured) {
    return configured;
  }
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, DEFAULT_DB_NAME);
}

function createSqliteInstance() {
  const dbPath = resolveDatabasePath();
  const instance = new Database(dbPath);
  instance.pragma('journal_mode = WAL');
  return instance;
}

function getSqliteInstance(): SqliteInstance {
  if (!sqliteInstance) {
    sqliteInstance = createSqliteInstance();
  }
  return sqliteInstance;
}

function createTables(db: SqliteInstance) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      department TEXT NOT NULL,
      base_salary REAL NOT NULL,
      currency TEXT NOT NULL,
      hire_date TEXT NOT NULL,
      is_active INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      login_id TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payroll_runs (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      period_start TEXT NOT NULL,
      period_end TEXT NOT NULL,
      gross_pay REAL NOT NULL,
      net_pay REAL NOT NULL,
      deductions_json TEXT NOT NULL,
      generated_at TEXT NOT NULL,
      FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
  `);
}

function seedMasterData(db: BetterSQLite3Database<Schema>) {
  const employeeCount = db.select().from(schema.employees).all().length;
  if (employeeCount === 0) {
    db.insert(schema.employees)
      .values(masterEmployees.map((emp) => ({ ...emp })))
      .run();
  }

  const userCount = db.select().from(schema.users).all().length;
  if (userCount === 0) {
    const passwordHash = hashSync('password123', 10);
    db.insert(schema.users)
      .values({
        id: randomUUID(),
        loginId: 'admin',
        passwordHash,
        displayName: 'Payroll Administrator',
        role: 'payroll_admin',
      })
      .run();
  }
}

export function getDb(): BetterSQLite3Database<Schema> {
  if (!drizzleDb) {
    const sqlite = getSqliteInstance();
    drizzleDb = drizzle(sqlite, { schema });
  }

  if (!initialized) {
    const sqlite = getSqliteInstance();
    createTables(sqlite);
    seedMasterData(drizzleDb);
    initialized = true;
  }

  return drizzleDb;
}
