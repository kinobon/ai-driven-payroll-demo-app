import { compare } from 'bcryptjs';

export function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}
