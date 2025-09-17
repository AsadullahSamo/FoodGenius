import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from 'pg';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const MIGRATIONS_DIR = path.resolve(__dirname, '../../migrations');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function ensureSchemaMigrations(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id BIGSERIAL PRIMARY KEY,
      version BIGINT NOT NULL UNIQUE,
      applied_at TIMESTAMP WITH TIME ZONE DEFAULT now()
    );
  `);
}

function parseVersion(filename) {
  // filenames start with the numeric timestamp portion
  const base = path.basename(filename);
  const m = base.match(/^(\d+)_/);
  if (!m) return null;
  return Number(m[1]);
}

async function getAppliedVersions(client) {
  const res = await client.query('SELECT version FROM schema_migrations');
  return new Set(res.rows.map(r => Number(r.version)));
}

async function applyMigration(client, version, sql) {
  console.log(`Applying migration ${version}...`);
  await client.query('BEGIN');
  try {
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
    await client.query('COMMIT');
    console.log(`Migrated ${version}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

async function run() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL not set. Aborting migrations.');
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await ensureSchemaMigrations(client);
    const applied = await getAppliedVersions(client);

    const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql'));
    const migrations = files.map(f => ({ file: f, version: parseVersion(f) }))
      .filter(m => m.version !== null)
      .sort((a, b) => a.version - b.version);

    for (const m of migrations) {
      if (applied.has(m.version)) {
        console.log(`Skipping applied migration ${m.version}`);
        continue;
      }
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, m.file), 'utf8');
      await applyMigration(client, m.version, sql);
    }

    console.log('All migrations applied.');
  } finally {
    client.release();
    await pool.end();
  }
}


if (process.argv[1] === __filename) {
  run().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

export default { run };
