#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

FAILED=0

note() { printf '%s\n' "$*"; }
ok()   { printf '  [ok]   %s\n' "$*"; }
bad()  { printf '  [MISS] %s\n' "$*"; FAILED=1; }
ask()  { printf '  [?]    %s\n' "$*"; }

note ""
note "ROAD.rw - first-time setup"
note "============================"

note ""
note "1. Required tools"
for tool in java mvn node npm psql; do
  if command -v "$tool" >/dev/null 2>&1; then
    ok "$tool found"
  else
    bad "$tool is not installed"
  fi
done
if [ "$FAILED" -ne 0 ]; then
  note ""
  note "Install the missing tools first: JDK 17+, Maven, Node 18+, PostgreSQL."
  exit 1
fi

note ""
note "2. Database"
DB_NAME=roadnet_platform2
if PGPASSWORD="${DB_PASSWORD:-postgres123}" psql -h localhost -U postgres \
     -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME';" 2>/dev/null | grep -q 1; then
  ok "database '$DB_NAME' already exists"
else
  ask "database '$DB_NAME' not found"
  if command -v createdb >/dev/null 2>&1; then
    if createdb -h localhost -U postgres "$DB_NAME" 2>/dev/null; then
      ok "created database '$DB_NAME'"
    else
      bad "could not create it automatically - run: sudo -u postgres createdb $DB_NAME"
    fi
  else
    bad "run: sudo -u postgres createdb $DB_NAME"
  fi
fi
note "        tables are created automatically on first backend start"

note ""
note "3. Gmail (needed for registration / reset emails)"
if [ -f backend/.env.mail ] && grep -qE '^MAIL_PASSWORD=.+' backend/.env.mail; then
  ok "backend/.env.mail is configured"
else
  ask "backend/.env.mail is missing - without it no email is sent"
  note ""
  bash backend/setup-mail.sh
fi

note ""
note "4. Frontend dependencies"
if [ -d frontend/node_modules ]; then
  ok "frontend/node_modules already installed"
else
  ask "installing frontend dependencies (takes a few minutes)"
  if (cd frontend && npm install); then
    ok "frontend dependencies installed"
  else
    bad "npm install failed"
  fi
fi

note ""
note "5. Git state"
if [ -z "$(git status --porcelain)" ]; then
  ok "working tree clean"
else
  ask "you have uncommitted changes (this is fine, nothing is overwritten)"
fi

note ""
note "============================================"
if [ "$FAILED" -ne 0 ]; then
  note "Some steps need your attention (see [MISS] above)."
else
  note "Setup is ready."
fi
note ""
note "Start the two servers in separate terminals:"
note "  terminal 1:  cd backend  && ./run-backend.sh      -> http://localhost:8080"
note "  terminal 2:  cd frontend && npm run dev          -> http://localhost:5173"
note ""
note "Then open http://localhost:5173 and register - the verification"
note "email arrives from musabendemichel@gmail.com."
note ""
