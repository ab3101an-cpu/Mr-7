import crypto from 'crypto';
import { asc, eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import { db } from '../src/db/index.ts';
import { ensureDatabaseSeeded } from '../src/db/repository.ts';
import { adminUsers, users } from '../src/db/schema.ts';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 1000 * 60 * 15; // 15 minutes

export interface AdminUserRow {
  id: number;
  email: string;
  username: string;
  passwordHash: string | null;
  mustChangePassword: boolean;
  recoveryTokenHash: string | null;
  recoveryExpiresAt: string | null;
  failedAttempts: number;
  lockedUntil: string | null;
  updatedAt: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function isStrongPassword(password: string): boolean {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

export function signSessionToken(adminId: number, email: string): string {
  const payload = {
    sub: adminId,
    email,
    role: 'admin' as const,
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function signCustomerSessionToken(userId: number, email: string): string {
  const payload = {
    sub: userId,
    email,
    role: 'customer' as const,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string
): { sub: number; email: string; role: 'admin' | 'customer'; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub: number;
      email: string;
      role?: 'admin' | 'customer';
      exp: number;
    };
    if (
      !parsed ||
      typeof parsed.sub !== 'number' ||
      (parsed.role !== 'admin' && parsed.role !== 'customer') ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return {
      sub: parsed.sub,
      email: parsed.email,
      role: parsed.role,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export async function getPrimaryAdmin(): Promise<AdminUserRow> {
  await ensureDatabaseSeeded();
  const rows = await db
    .select()
    .from(adminUsers)
    .orderBy(asc(adminUsers.id))
    .limit(1);

  if (rows.length > 0) {
    return rows[0];
  }

  const email = (process.env.ADMIN_EMAIL || 'h8243293@gmail.com').trim().toLowerCase();
  const now = new Date().toISOString();
  const [created] = await db
    .insert(adminUsers)
    .values({
      email,
      username: '',
      passwordHash: null,
      mustChangePassword: true,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: adminUsers.email,
      set: { updatedAt: now },
    })
    .returning();
  return created;
}

export function getEnvAdminPassword(): string {
  return (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
}

export async function getAdminAuthMeta(authenticated = false): Promise<{
  email: string;
  username: string;
  needsInitialClaim: boolean;
  mustChangePassword: boolean;
  hasEnvPasswordConfigured: boolean;
}> {
  const admin = await getPrimaryAdmin();
  const envPass = getEnvAdminPassword();
  const hasDbHash = Boolean(admin.passwordHash);
  return {
    email: authenticated ? admin.email : '',
    username: authenticated ? admin.username : '',
    needsInitialClaim: !hasDbHash && envPass.length === 0,
    mustChangePassword: Boolean(admin.mustChangePassword) || (!hasDbHash && envPass.length > 0),
    hasEnvPasswordConfigured: envPass.length > 0,
  };
}

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: number;
    email: string;
  };
}

export interface AuthenticatedCustomerRequest extends Request {
  customer?: {
    id: number;
    uid: string;
    email: string;
    displayName: string;
  };
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const token = header.slice(7).trim();
    const decoded = verifySessionToken(token);
    if (!decoded || decoded.role !== 'admin') {
      res.status(401).json({ error: 'Invalid or expired admin session.' });
      return;
    }
    const admin = await getPrimaryAdmin();
    if (admin.id !== decoded.sub) {
      res.status(401).json({ error: 'Session no longer valid.' });
      return;
    }
    req.admin = { id: admin.id, email: admin.email };
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(500).json({ error: 'Authentication verification failed.' });
  }
}

export async function resolveOptionalCustomerFromRequest(
  req: Request
): Promise<{ id: number; uid: string; email: string; displayName: string } | null> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const decoded = verifySessionToken(token);
  if (!decoded || decoded.role !== 'customer') return null;

  const rows = await db
    .select({
      id: users.id,
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
    })
    .from(users)
    .where(eq(users.id, decoded.sub))
    .limit(1);

  return rows[0] || null;
}

export async function requireCustomerAuth(
  req: AuthenticatedCustomerRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const customer = await resolveOptionalCustomerFromRequest(req);
    if (!customer) {
      res.status(401).json({ error: 'Please sign in to access your customer account.' });
      return;
    }
    req.customer = customer;
    next();
  } catch (err) {
    console.error('Customer auth verification error:', err);
    res.status(500).json({ error: 'Customer authentication verification failed.' });
  }
}

export function checkLoginLockout(admin: AdminUserRow): string | null {
  if (!admin.lockedUntil) return null;
  const unlockTime = Date.parse(admin.lockedUntil);
  if (!Number.isNaN(unlockTime) && Date.now() < unlockTime) {
    const minutes = Math.ceil((unlockTime - Date.now()) / 60000);
    return `Too many failed attempts. Please wait ${minutes} minute(s) before retrying.`;
  }
  return null;
}

export async function recordFailedLogin(adminId: number, currentAttempts: number): Promise<void> {
  const nextAttempts = currentAttempts + 1;
  const lockedUntil =
    nextAttempts >= MAX_FAILED_ATTEMPTS
      ? new Date(Date.now() + LOCKOUT_MS).toISOString()
      : null;
  await db
    .update(adminUsers)
    .set({
      failedAttempts: nextAttempts,
      lockedUntil,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(adminUsers.id, adminId));
}

export async function resetLoginFailures(adminId: number): Promise<void> {
  await db
    .update(adminUsers)
    .set({
      failedAttempts: 0,
      lockedUntil: null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(adminUsers.id, adminId));
}
