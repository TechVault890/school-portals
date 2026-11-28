import { hash, verify } from '@node-rs/argon2';
import { createHash } from 'crypto';

export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    memoryCost: Number(process.env.ARGON2_MEMORY_KIB ?? 19456),
    timeCost: Number(process.env.ARGON2_TIME_COST ?? 2),
    parallelism: Number(process.env.ARGON2_PARALLELISM ?? 1),
  });
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return verify(hash, password);
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
