import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function buildPoolConfig(): PoolConfig {
  const connectionString =
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.SQL_URL || '';
  const useSsl =
    process.env.SQL_SSL === 'true' ||
    connectionString.includes('sslmode=require') ||
    connectionString.includes('ssl=true');

  if (connectionString && !process.env.SQL_HOST) {
    return {
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 25000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    };
  }

  return {
    host: process.env.SQL_HOST || process.env.PGHOST || '127.0.0.1',
    port: Number(process.env.SQL_PORT || process.env.PGPORT || 5432),
    user: process.env.SQL_USER || process.env.PGUSER,
    password: process.env.SQL_PASSWORD || process.env.PGPASSWORD,
    database: process.env.SQL_DB_NAME || process.env.PGDATABASE,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 25000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export function isTransientDbError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; cause?: unknown };
  const code = String(e.code || '');
  const msg = String(e.message || '').toLowerCase();
  if (
    [
      'ECONNRESET',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'ENOTFOUND',
      'EPIPE',
      '57P01',
      '57P02',
      '57P03',
      '08000',
      '08003',
      '08006',
      '08001',
      '08004',
    ].includes(code)
  ) {
    return true;
  }
  if (
    msg.includes('connection terminated') ||
    msg.includes('starting up') ||
    msg.includes('timeout expired') ||
    msg.includes('could not connect') ||
    msg.includes('econnreset') ||
    msg.includes('econnrefused') ||
    msg.includes('server closed the connection')
  ) {
    return true;
  }
  if (e.cause) return isTransientDbError(e.cause);
  return false;
}

export async function withDbRetry<T>(
  operation: () => Promise<T>,
  label = 'db-query',
  maxAttempts = 4
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt >= maxAttempts || !isTransientDbError(err)) {
        throw err;
      }
      const delayMs = Math.min(4000, 450 * Math.pow(2, attempt - 1));
      console.warn(
        `[MR7 DB] Transient error in ${label} (attempt ${attempt}/${maxAttempts}), retrying in ${delayMs}ms:`,
        (err as Error).message
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export const db = drizzle(pool, { schema });
export { pool };

