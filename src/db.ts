import mysql from 'mysql2/promise';

// Real MySQL persistence layer. Enabled only when DB_HOST is configured
// (e.g. via .env locally, or repository secrets in the GitHub Actions
// workflows) — otherwise the server and scripts fall back to the bundled
// in-memory seed data, so local development without a database still works.

let pool: mysql.Pool | null = null;

export function isDbEnabled(): boolean {
  return Boolean(process.env.DB_HOST);
}

export function getPool(): mysql.Pool {
  if (!isDbEnabled()) {
    throw new Error('DB_HOST is not configured — MySQL persistence is disabled.');
  }
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      // Managed MySQL providers (Aiven, PlanetScale, Cloud SQL, RDS) require TLS.
      // Set DB_SSL_CA to the provider's CA certificate (PEM contents) for full
      // chain verification in production; without it we still encrypt the
      // connection but don't verify the server certificate.
      ssl: process.env.DB_SSL_CA
        ? { ca: process.env.DB_SSL_CA }
        : { rejectUnauthorized: false },
      waitForConnections: true,
      connectionLimit: 5,
      dateStrings: true, // keep DATE/DATETIME columns as 'YYYY-MM-DD[ HH:mm:ss]' strings, matching the app's TS types
    });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
