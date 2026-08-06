import mysql, { Pool, PoolOptions, RowDataPacket } from 'mysql2/promise';

let pool: Pool | null = null;

function getPoolConfig(): PoolOptions {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'adwitix_user',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'adwitix_vehicle_db',
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    timezone: 'Z',
  };
}

export async function initDatabase() {
  if (pool) {
    return pool;
  }

  pool = mysql.createPool(getPoolConfig());

  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log('[DB] MySQL connection pool initialized.');
    return pool;
  } catch (error) {
    await pool.end();
    pool = null;
    throw new Error(`[DB] Failed to connect to MySQL: ${(error as Error).message}`);
  }
}

export async function query<T extends RowDataPacket | Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (!pool) {
    throw new Error('Database pool is not initialized.');
  }

  const [rows] = await pool.query(sql, params);
  return rows as T[];
}

export async function closeDatabase() {
  if (!pool) {
    return;
  }

  await pool.end();
  pool = null;
  console.log('[DB] MySQL connection pool closed.');
}
