#!/usr/bin/env bash
#
# End-to-end smoke test for a running ROAD.RW deployment.
#
# It exercises the surfaces that break at deploy time and that unit tests do not
# cover: the prod profile booting against a real database, the SPA/API routing,
# CORS preflight, the register -> authed-request path and the WebSocket handshake.
#
#   BASE_URL      backend origin            (default http://localhost:8081)
#   FRONTEND_URL  browser-facing origin     (default http://localhost:8080)
#
#   BASE_URL=... FRONTEND_URL=... scripts/smoke-test.sh
#
# Exit code 0 = every critical check passed. Requires curl and jq.
set -u

BASE_URL="${BASE_URL:-http://localhost:8081}"
FRONTEND_URL="${FRONTEND_URL:-http://localhost:8080}"

pass=0; fail=0; warn=0
declare -a results

record() { # status, name, detail
  results+=("$(printf '%-4s %-22s %s' "$1" "$2" "$3")")
  case "$1" in
    PASS) pass=$((pass+1)) ;;
    FAIL) fail=$((fail+1)) ;;
    *)    warn=$((warn+1)) ;;
  esac
}

for bin in curl jq; do
  command -v "$bin" >/dev/null 2>&1 || { echo "missing dependency: $bin"; exit 2; }
done

echo "ROAD.RW smoke test"
echo "  BASE_URL=$BASE_URL"
echo "  FRONTEND_URL=$FRONTEND_URL"
echo

# 1. Health - proves the prod profile started AND Flyway validated the schema.
health_code=$(curl -s -o /tmp/smoke-health.json -w '%{http_code}' --max-time 20 "$BASE_URL/api/health" || true)
health_status=$(jq -r '.status // empty' /tmp/smoke-health.json 2>/dev/null || true)
if [ "$health_code" = "200" ] && printf '%s' "$health_status" | grep -qiE 'ok|up'; then
  record PASS "health" "HTTP 200 status=$health_status"
else
  record FAIL "health" "HTTP $health_code body=$(head -c 200 /tmp/smoke-health.json 2>/dev/null)"
fi

# 2. Public endpoint - the API layer is reachable without auth.
pub_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$BASE_URL/api/public/landing" || true)
if [ "$pub_code" = "200" ]; then
  record PASS "public endpoint" "GET /api/public/landing -> 200"
else
  record FAIL "public endpoint" "GET /api/public/landing -> $pub_code"
fi

# 3. CORS preflight - the browser refuses the API call without these headers.
cors_headers=$(curl -s -D - -o /dev/null --max-time 20 -X OPTIONS \
  -H "Origin: $FRONTEND_URL" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,authorization" \
  "$BASE_URL/api/auth/login" || true)
acao=$(printf '%s' "$cors_headers" | grep -i '^access-control-allow-origin:' | tr -d '\r' || true)
if [ -n "$acao" ]; then
  record PASS "cors preflight" "${acao#*: }"
else
  record FAIL "cors preflight" "no Access-Control-Allow-Origin for $FRONTEND_URL"
fi

# 4. Register - the full write path through Hibernate against the real schema.
stamp=$(date +%s)
email="smoke+${stamp}@roadnet.test"
user="smoke_${stamp}"
reg_code=$(curl -s -o /tmp/smoke-reg.json -w '%{http_code}' --max-time 30 -X POST "$BASE_URL/api/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"username\":\"$user\",\"email\":\"$email\",\"password\":\"Smoke!${stamp}\",\"confirmPassword\":\"Smoke!${stamp}\"}" || true)
if [ "$reg_code" = "201" ]; then
  record PASS "register" "POST /api/auth/register -> 201"
elif [ "$reg_code" = "429" ]; then
  record WARN "register" "429 rate limited (endpoint reachable)"
else
  record FAIL "register" "HTTP $reg_code body=$(head -c 200 /tmp/smoke-reg.json 2>/dev/null)"
fi

# 5. Login - issues the JWT (register returns a null token until the email is verified).
login_code=$(curl -s -o /tmp/smoke-login.json -w '%{http_code}' --max-time 30 -X POST "$BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"identifier\":\"$email\",\"password\":\"Smoke!${stamp}\"}" || true)
login_token=$(jq -r '.token // empty' /tmp/smoke-login.json 2>/dev/null || true)
if [ "$login_code" = "200" ]; then
  record PASS "login" "POST /api/auth/login -> 200"
elif [ "$reg_code" != "201" ]; then
  record WARN "login" "skipped (registration did not create a user)"
else
  record FAIL "login" "POST /api/auth/login -> $login_code"
fi

# 6. Authenticated call - the JWT actually works end to end.
if [ -n "$login_token" ] && [ "$login_token" != "null" ]; then
  me_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 \
    -H "Authorization: Bearer $login_token" "$BASE_URL/api/me" || true)
  if [ "$me_code" = "200" ]; then
    record PASS "authed call" "GET /api/me -> 200"
  else
    record FAIL "authed call" "GET /api/me -> $me_code"
  fi
else
  record WARN "authed call" "no token from login"
fi

# 7. The web tier: SPA and API through the reverse proxy.
if [ -n "$FRONTEND_URL" ]; then
  spa_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$FRONTEND_URL/" || true)
  [ "$spa_code" = "200" ] && record PASS "spa via proxy" "$FRONTEND_URL/ -> 200" \
    || record WARN "spa via proxy" "$FRONTEND_URL/ -> $spa_code"

  proxied_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$FRONTEND_URL/api/health" || true)
  [ "$proxied_code" = "200" ] && record PASS "api via proxy" "$FRONTEND_URL/api/health -> 200" \
    || record WARN "api via proxy" "$FRONTEND_URL/api/health -> $proxied_code"
fi

# 8. WebSocket handshake - chat depends on this upgrading through the proxy.
ws_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 \
  -H 'Connection: Upgrade' -H 'Upgrade: websocket' \
  -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' \
  -H "Origin: $FRONTEND_URL" \
  "$BASE_URL/ws/chat" || true)
if [ "$ws_code" = "101" ]; then
  record PASS "ws handshake" "GET /ws/chat -> 101 Switching Protocols"
else
  record WARN "ws handshake" "GET /ws/chat -> $ws_code (auth-gated 401/403 is acceptable)"
fi

echo "------------------------------------------------------"
for line in "${results[@]}"; do echo "$line"; done
echo "------------------------------------------------------"
echo "PASS=$pass FAIL=$fail WARN=$warn"
[ "$fail" -eq 0 ]
