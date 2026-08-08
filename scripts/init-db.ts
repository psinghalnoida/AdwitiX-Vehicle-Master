// One-time (idempotent — every statement is CREATE ... IF NOT EXISTS / CREATE
// OR REPLACE VIEW) database initializer. Run via `npm run db:init`, or the
// db-init GitHub Actions workflow (Actions > db-init > Run workflow).
//
// Requires DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME env vars.

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';

async function main() {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL_CA } = process.env;
  if (!DB_HOST || !DB_USER || !DB_NAME) {
    console.error('Missing required env vars: DB_HOST, DB_USER, DB_NAME (DB_PASSWORD, DB_PORT optional).');
    process.exit(1);
  }

  const schemaPath = path.join(process.cwd(), 'schema_mysql.sql');
  let sql = fs.readFileSync(schemaPath, 'utf8');

  // The DDL file opens with CREATE DATABASE / USE statements for a fresh
  // standalone MySQL instance. Managed providers (Aiven, PlanetScale, RDS)
  // hand out a single pre-provisioned database and the connecting user often
  // lacks CREATE DATABASE privilege, so we run everything else against
  // whichever database DB_NAME already points at instead.
  sql = sql
    .replace(/CREATE DATABASE IF NOT EXISTS[\s\S]*?;/i, '')
    .replace(/USE\s+`?[\w]+`?\s*;/i, '');

  console.log(`Connecting to ${DB_HOST}:${DB_PORT || 3306}/${DB_NAME}...`);
  const connection = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT) || 3306,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    ssl: DB_SSL_CA ? { ca: DB_SSL_CA } : { rejectUnauthorized: false },
    multipleStatements: true,
  });

  console.log('Applying schema_mysql.sql (tables, seed data, views)...');
  await connection.query(sql);
  console.log('Schema applied successfully.');

  const [tables] = await connection.query('SHOW TABLES');
  console.log('Tables now present:', (tables as any[]).map(r => Object.values(r)[0]).join(', '));

  await connection.end();
}

main().catch(err => {
  console.error('Schema initialization failed:', err);
  process.exit(1);
});
