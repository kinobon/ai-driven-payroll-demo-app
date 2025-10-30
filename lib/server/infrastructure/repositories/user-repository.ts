import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { eq } from 'drizzle-orm';
import type { UserAccount } from '../../core/domain';
import type { UserRepository } from '../../core/ports';
import type * as schema from '../db/schema';
import { users } from '../db/schema';

type Database = BetterSQLite3Database<typeof schema>;

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async findByLoginId(loginId: string): Promise<UserAccount | undefined> {
    const row = this.db
      .select()
      .from(users)
      .where(eq(users.loginId, loginId))
      .get();
    if (!row) {
      return undefined;
    }

    return {
      id: row.id,
      loginId: row.loginId,
      passwordHash: row.passwordHash,
      displayName: row.displayName,
      role: row.role as UserAccount['role'],
    };
  }
}
