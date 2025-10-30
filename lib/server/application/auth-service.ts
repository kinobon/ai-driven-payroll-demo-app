import type { AuthTokenPayload, UserAccount } from '../core/domain';
import type { UserRepository } from '../core/ports';
import { verifyPassword } from '../security/password';
import { createJwt } from '../security/token';

export interface AuthResult {
  token: string;
  user: Pick<UserAccount, 'displayName' | 'loginId' | 'role'>;
}

export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  async authenticate(loginId: string, password: string): Promise<AuthResult> {
    const user = await this.userRepository.findByLoginId(loginId);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    const payload: AuthTokenPayload = {
      sub: user.id,
      loginId: user.loginId,
      role: user.role,
      displayName: user.displayName,
    };

    const token = await createJwt(payload);

    return {
      token,
      user: {
        displayName: user.displayName,
        loginId: user.loginId,
        role: user.role,
      },
    };
  }
}
