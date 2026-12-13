#!/bin/bash
# Load the client-facing demo data into the local or hosted database.
#
# Local (the default):
#   scripts/load-demo-data.sh
#
# Hosted, using the direct connection string from Supabase (Project settings >
# Database > Connection string):
#   DATABASE_URL='postgresql://postgres.[ref]:[password]@...' \
#     CONFIRM_DEMO=yes scripts/load-demo-data.sh
#
# The same SQL can be pasted into the Supabase SQL editor instead:
#   supabase/client-demo-data.sql
#
# The seed is idempotent. It refreshes the fixed demo rows and the password for
# the documented test accounts. Do not run it against a database with real
# customer records unless that is what you intend.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SQL="$ROOT/supabase/client-demo-data.sql"
PSQL="${PSQL:-$(command -v psql || echo /opt/homebrew/bin/psql)}"

if [ ! -x "$PSQL" ]; then
  echo "psql is required. Install the PostgreSQL client tools and try again." >&2
  exit 1
fi

DATABASE_URL_VALUE="${DATABASE_URL:-${SUPABASE_DB_URL:-}}"

if [ -n "$DATABASE_URL_VALUE" ]; then
  if [ "${CONFIRM_DEMO:-}" != "yes" ]; then
    echo "Refusing to write demo data to a remote database without CONFIRM_DEMO=yes." >&2
    echo "Run again with CONFIRM_DEMO=yes once you are sure this is the demo/staging database." >&2
    exit 1
  fi

  echo "Applying client demo data to the remote database."
  "$PSQL" "$DATABASE_URL_VALUE" -v ON_ERROR_STOP=1 -f "$SQL"
else
  PGPORT="${PGPORT:-55433}"
  DB="${DB:-app}"
  echo "Applying client demo data to the local database $DB on 127.0.0.1:$PGPORT."
  PGPASSWORD="${PGPASSWORD:-postgres}" "$PSQL" \
    -h 127.0.0.1 -p "$PGPORT" -U postgres -d "$DB" \
    -v ON_ERROR_STOP=1 -f "$SQL"
fi

echo "Client demo data loaded."
