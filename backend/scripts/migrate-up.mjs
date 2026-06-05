/**
 * Run migrations with dotenv + Supabase-compatible SSL (matches src/db/index.ts).
 */
import { config } from 'dotenv';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: join(root, '.env') });

// Supabase direct host is IPv6-only; Windows often needs this for db.*.supabase.co
if (!process.env.NODE_OPTIONS?.includes('ipv6first')) {
  process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, '--dns-result-order=ipv6first']
    .filter(Boolean)
    .join(' ');
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required in backend/.env');
  process.exit(1);
}

if (process.env.DB_SSL === 'true') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const result = spawnSync(
  'npx',
  [
    'node-pg-migrate',
    'up',
    '--migrations-dir',
    'src/db/migrations',
    '--migration-file-language',
    'ts',
    '--tsx',
  ],
  { cwd: root, stdio: 'inherit', shell: true, env: process.env },
);

process.exit(result.status ?? 1);
