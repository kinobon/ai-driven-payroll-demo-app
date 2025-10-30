import type { UserAccount } from '../../core/domain';
import type { UserRepository } from '../../core/ports';
import { getStore } from '../db/client';

export class UserDataRepository implements UserRepository {
  async findByLoginId(loginId: string): Promise<UserAccount | undefined> {
    const { users } = getStore();
    const user = users.find((entry) => entry.loginId === loginId);
    if (!user) return undefined;
    return {
      id: user.id,
      loginId: user.loginId,
      passwordHash: user.passwordHash,
      displayName: user.displayName,
      role: user.role as UserAccount['role'],
    };
  }
}
