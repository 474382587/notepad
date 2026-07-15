#!/bin/sh
set -eu
cd /app

echo "[entrypoint] starting pid=$$"
mkdir -p /app/data
export DATABASE_URL="${DATABASE_URL:-file:/app/data/notepad.db}"
export PORT="${PORT:-3000}"
export HOST="${HOST:-0.0.0.0}"
export NODE_ENV=production

echo "[entrypoint] DATABASE_URL=$DATABASE_URL PORT=$PORT HOST=$HOST"
ls -la /app/data || true

echo "[entrypoint] prisma db push"
npx prisma db push

echo "[entrypoint] seed (optional)"
npx tsx prisma/seed.ts || echo "[entrypoint] seed skipped/failed"

echo "[entrypoint] starting server"
exec npx tsx server/start.ts
