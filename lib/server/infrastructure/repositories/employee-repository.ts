import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { asc, eq } from 'drizzle-orm';
import type { Employee } from '../../core/domain';
import type { EmployeeRepository } from '../../core/ports';
import type * as schema from '../db/schema';
import { employees } from '../db/schema';

type Database = BetterSQLite3Database<typeof schema>;

export class DrizzleEmployeeRepository implements EmployeeRepository {
  constructor(private readonly db: Database) {}

  async findAll(): Promise<Employee[]> {
    const rows = this.db
      .select()
      .from(employees)
      .orderBy(asc(employees.fullName))
      .all();
    return rows.map(mapEmployeeRow);
  }

  async findById(id: string): Promise<Employee | undefined> {
    const row = this.db
      .select()
      .from(employees)
      .where(eq(employees.id, id))
      .get();
    return row ? mapEmployeeRow(row) : undefined;
  }
}

function mapEmployeeRow(row: typeof employees.$inferSelect): Employee {
  return {
    id: row.id,
    code: row.code,
    fullName: row.fullName,
    department: row.department,
    baseSalary: row.baseSalary,
    currency: row.currency as Employee['currency'],
    hireDate: row.hireDate,
    isActive: row.isActive,
  };
}
