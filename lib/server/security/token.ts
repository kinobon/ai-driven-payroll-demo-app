import { SignJWT, jwtVerify } from 'jose';
import type { AuthTokenPayload } from '../core/domain';

function getEncodedSecret() {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  return new TextEncoder().encode(secret);
}

export async function createJwt(payload: AuthTokenPayload) {
  const secret = getEncodedSecret();

  return new SignJWT({
    loginId: payload.loginId,
    role: payload.role,
    displayName: payload.displayName,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setSubject(payload.sub)
    .setExpirationTime('2h')
    .sign(secret);
}

export async function verifyJwt(token: string): Promise<AuthTokenPayload> {
  const secret = getEncodedSecret();
  const { payload } = await jwtVerify(token, secret);
  return {
    sub: payload.sub as string,
    loginId: payload.loginId as string,
    role: payload.role as AuthTokenPayload['role'],
    displayName: payload.displayName as string,
  };
}
