import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { store } from './store.ts';

export interface AdminSessionPayload {
  username: string;
  iat: number;
  exp: number;
}

export interface AdminAuthenticatedRequest extends Request {
  admin?: AdminSessionPayload;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

// Cryptographically random fallback per boot if SESSION_SECRET env var is unset
const SIGNING_SECRET: Buffer =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? Buffer.from(process.env.SESSION_SECRET.trim(), 'utf8')
    : crypto.randomBytes(32);

export function hasEnvAdminPassword(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

export function getEnvAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || 'admin').trim() || 'admin';
}

export function getAuthStatus(): {
  setupRequired: boolean;
  envConfigured: boolean;
  configuredUsernameHint?: string;
} {
  if (hasEnvAdminPassword()) {
    return {
      setupRequired: false,
      envConfigured: true,
    };
  }
  const claimed = store.getAdminAccount();
  return {
    setupRequired: !claimed,
    envConfigured: false,
    configuredUsernameHint: claimed ? claimed.username : undefined,
  };
}

export function hashPassword(password: string): { passwordHash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { passwordHash: derived, salt };
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyPassword(username: string, password: string): { valid: boolean; resolvedUsername: string } {
  const cleanUser = username.trim();
  if (!cleanUser || !password) {
    return { valid: false, resolvedUsername: '' };
  }

  // Configured process.env ADMIN_PASSWORD always overrides any claimed fallback hash
  if (hasEnvAdminPassword()) {
    const envUser = getEnvAdminUsername();
    const envPass = process.env.ADMIN_PASSWORD!.trim();
    const userMatches = timingSafeCompareStrings(cleanUser.toLowerCase(), envUser.toLowerCase());
    const passMatches = timingSafeCompareStrings(password, envPass);
    return { valid: userMatches && passMatches, resolvedUsername: envUser };
  }

  const claimed = store.getAdminAccount();
  if (!claimed) {
    return { valid: false, resolvedUsername: '' };
  }

  const userMatches = timingSafeCompareStrings(cleanUser.toLowerCase(), claimed.username.toLowerCase());
  const derived = crypto.scryptSync(password, claimed.salt, 64);
  const storedBuf = Buffer.from(claimed.passwordHash, 'hex');
  const passMatches = derived.length === storedBuf.length && crypto.timingSafeEqual(derived, storedBuf);
  return { valid: userMatches && passMatches, resolvedUsername: claimed.username };
}

export function createSessionToken(username: string): string {
  const now = Date.now();
  const payload: AdminSessionPayload = {
    username,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): AdminSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, providedSignature] = parts;
  if (!encodedPayload || !providedSignature) {
    return null;
  }

  const expectedSignature = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSignature, 'utf8');
  const sigBufB = Buffer.from(expectedSignature, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as AdminSessionPayload;
    if (!payload.username || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function requireAdmin(
  req: AdminAuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.admin = session;
  next();
}
