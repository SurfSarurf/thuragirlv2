#!/usr/bin/env bash
# Run with PostgreSQL 17 on PATH, backend dependencies installed, and Playwright on NODE_PATH.
set -euo pipefail
web=$(cd "$(dirname "$0")/.." && pwd)
api=$(cd "${PILOT_API:-$web/../backend}" && pwd)
dir=$(mktemp -d /tmp/tg-pilot.XXXXXXXX)
dir=$(cd "$dir" && pwd -P)
mkdir "$dir/api" "$dir/web"
git -C "$api" archive d868ae216ea8f250cd898ca2ea8c74ba64572f00 | tar -xf - -C "$dir/api"
git -C "$web" archive 4077ec40 | tar -xf - -C "$dir/web"
ln -s "$api/node_modules" "$dir/api/node_modules"
mkdir -p "$dir/web/test"
cp "$web"/src/pilot*.js "$dir/web/src/"
cp "$web/test/pilot.cjs" "$web/test/dbd.cjs" "$dir/web/test/"
cp "$web/test/pilot-web.spec.ts" "$dir/api/test/db/"
cd "$dir/api"
node -e "require.resolve('playwright')"
node_modules/.bin/prisma generate
port=${PILOT_TEST_PORT:-56231}
export PILOT_WEB="$dir/web" TEST_DATABASE_ADMIN_URL="postgresql://postgres@127.0.0.1:$port/postgres"
initdb -D "$dir/db" -U postgres --locale=C -E UTF8 -A trust > "$dir/init.log"
pg_ctl -D "$dir/db" -l "$dir/server.log" -o "-p $port -k $dir -h 127.0.0.1 -c timezone=UTC" start
trap 'pg_ctl -D "$dir/db" -m fast stop' EXIT
node_modules/.bin/vitest run --project db pilot-web
