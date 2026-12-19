#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS_ON_BOOT:-true}" = "true" ]; then
  echo "[entrypoint] Running Prisma migrations..."
  ./node_modules/.bin/prisma migrate deploy
fi

exec node dist/main.js
