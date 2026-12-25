#!/usr/bin/env bash
# Runs the database tests on a PostgreSQL server of its own, or on DATABASE_URL when that is set.
# Supabase has the three roles below. A plain server does not, so they are made first.
set -euo pipefail
cd "$(dirname "$0")/.."
run() { psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 "$@"; }
for role in anon authenticated service_role; do
  run -c "do \$\$ begin create role $role nologin; exception when duplicate_object then null; end \$\$"
done
for file in supabase/migrations/*.sql; do run -1 -f "$file"; done
failed=0
for file in supabase/tests/*.test.sql; do
  out=$(run -At -f "$file"); echo "$out"
  if grep -qE '^not ok|^# Looks like' <<<"$out"; then failed=1; fi
done
exit $failed
