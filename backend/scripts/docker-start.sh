#!/bin/sh
set -e
cd "$(dirname "$0")/.."

echo "Running database migrations..."
npx node-pg-migrate up --migrations-dir src/db/migrations --migration-file-language ts --tsx

if [ "${RUN_DB_SEED:-false}" = "true" ]; then
  echo "Seeding reference data..."
  npx tsx src/db/run-seed.ts
fi

echo "Starting API server..."
exec node dist/index.js
