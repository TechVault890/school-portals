import { sign, verify, type SignOptions } from 'jsonwebtoken';
import { AppError } from '@sp/shared';

function accessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not set.');
  return secret;
}

function refreshSecret(): string {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error('JWT_REFRESH_SECRET is not set.');
  return secret;
}

export type TokenPayload = {
  userId: string;
  tenantId: string;
  role: string;
  sessionId: string;
  type: 'access' | 'refresh';
};

type BasePayload = Omit<TokenPayload, 'type'>;

function signToken(payload: BasePayload, secret: string, ttl: string, type: 'access' | 'refresh'): string {
  const options: SignOptions = { expiresIn: ttl as unknown as SignOptions['expiresIn'] };
  return sign({ ...payload, type } as object, secret, options);
}

export function signAccessToken(payload: BasePayload): string {
  return signToken(payload, accessSecret(), process.env.ACCESS_TOKEN_TTL ?? '900s', 'access');
}

export function signRefreshToken(payload: BasePayload): string {
  return signToken(payload, refreshSecret(), process.env.REFRESH_TOKEN_TTL ?? '1209600s', 'refresh');
}

export function verifyAccessToken(token: string): TokenPayload {
  return verifyToken(token, 'access');
}

export function verifyRefreshToken(token: string): TokenPayload {
  return verifyToken(token, 'refresh');
}

function verifyToken(token: string, type: 'access' | 'refresh'): TokenPayload {
  const secret = type === 'access' ? accessSecret() : refreshSecret();
  try {
    const decoded = verify(token, secret) as TokenPayload;
    if (decoded.type !== type) throw new Error('wrong token type');
    return decoded;
  } catch {
    throw AppError.unauthenticated('Invalid or expired token.');
  }
}
