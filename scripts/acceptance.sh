#!/usr/bin/env bash
# Full automated acceptance run: backend integration+unit, frontend unit, build.
# Real PostgreSQL via Testcontainers (never H2). Stops on first failure.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export DOCKER_HOST="${DOCKER_HOST:-unix:///run/user/1000/podman/podman.sock}"
export TESTCONTAINERS_RYUK_DISABLED="${TESTCONTAINERS_RYUK_DISABLED:-true}"

fail=0
run() { echo; echo "=== $1 ==="; shift; "$@" || { echo "!! FAILED: $*"; fail=1; }; }

run "Phase 1 — backend (Testcontainers PostgreSQL)" bash -c "cd '$ROOT/backend' && mvn -B clean test"
run "Phase 2 — frontend unit" bash -c "cd '$ROOT/frontend' && npm test --silent"
run "Phase 3 — frontend production build" bash -c "cd '$ROOT/frontend' && npm run build"

echo
if [ "$fail" -eq 0 ]; then echo "ACCEPTANCE: all automated phases PASSED"; else echo "ACCEPTANCE: FAILURES present"; fi
exit "$fail"
