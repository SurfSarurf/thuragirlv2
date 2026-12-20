#!/usr/bin/env bash
# Stage patches with git apply --index or commit them first in both repos.
# Requires backend dependencies, Playwright on NODE_PATH and PostgreSQL on PATH
# (or PILOT_DOCKER=1 with a local postgres:16 image).
set -euo pipefail
web=$(cd "$(dirname "$0")/.." && pwd)
api=$(cd "${PILOT_API:-$web/../backend}" && pwd)
dir=$(mktemp -d "${TMPDIR:-/tmp}/tg-pilot.XXXXXXXX")
dir=$(cd "$dir" && pwd -P)
mkdir "$dir/api" "$dir/web"

# The index includes new files from a staged patch and equals HEAD after commit.
snapshot() {
  local tree
  tree=$(git -C "$1" write-tree)
  printf '%s tree %s\n' "$2" "$tree"
  git -C "$1" archive "$tree" | tar -xf - -C "$dir/$2"
}
snapshot "$api" api
snapshot "$web" web
ln -s "$api/node_modules" "$dir/api/node_modules"
# Keep the explicit working-copy overrides for local Pilot UI development.
mkdir -p "$dir/web/test"
cp "$web"/src/pilot*.js "$dir/web/src/"
cp "$web/test/pilot.cjs" "$web/test/dbd.cjs" "$dir/web/test/"
cp "$web/test/pilot-web.spec.ts" "$dir/api/test/db/"
cd "$dir/api"
node -e "require.resolve('playwright')"
node_modules/.bin/prisma generate
port=${PILOT_TEST_PORT:-56231}
export PILOT_WEB="$dir/web"
if [[ ${PILOT_DOCKER:-0} == 1 ]]; then
  password=$(openssl rand -hex 16)
  cid=$(POSTGRES_PASSWORD="$password" docker run --rm --pull never -d --env POSTGRES_PASSWORD \
    -p "127.0.0.1:$port:5432" postgres:16)
  trap 'docker stop "$cid" >/dev/null' EXIT
  for ((i=0; i<45; i++)); do
    docker exec "$cid" pg_isready -h 127.0.0.1 -U postgres >/dev/null && break
    sleep 1
  done
  docker exec "$cid" pg_isready -h 127.0.0.1 -U postgres >/dev/null
  export TEST_DATABASE_ADMIN_URL="postgresql://postgres:$password@127.0.0.1:$port/postgres"
else
  export TEST_DATABASE_ADMIN_URL="postgresql://postgres@127.0.0.1:$port/postgres"
  initdb -D "$dir/db" -U postgres --locale=C -E UTF8 -A trust > "$dir/init.log"
  pg_ctl -D "$dir/db" -l "$dir/server.log" -o "-p $port -k $dir -h 127.0.0.1 -c timezone=UTC" start
  trap 'pg_ctl -D "$dir/db" -m fast stop' EXIT
fi
node_modules/.bin/vitest run --project db pilot-web
