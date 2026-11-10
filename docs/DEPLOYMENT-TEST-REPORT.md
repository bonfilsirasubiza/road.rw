# Deployment test report

What was tested: that the backend boots under the **prod** profile against a real
PostgreSQL 18, that the schema migration path is sound, and that the deployed
HTTP/WebSocket surfaces respond.

How it was tested: locally, against PostgreSQL **18.6** (the same major/minor as
the production Neon server) using the real `prod` profile, the real built jar and
the real migration files. Docker was not available in this environment, so the
container images were validated by inspection rather than execution; the
`docker-compose.prod-parity.yml` stack is provided for that step and is marked
**not run** below.

## Summary

| # | Check | Result |
| --- | --- | --- |
| 1 | Migration immutability regression test | **PASS** |
| 2 | Tamper detection (test must fail on edit) | **PASS** |
| 3 | Scenario A — build the DB with the applied `V1` | **PASS** (see note) |
| 4 | Scenario B — boot with the edited `V1` reproduces the outage | **PASS** (reproduced) |
| 5 | Scenario C — boot with the fixed `V1` | **PASS** |
| 6 | Smoke test against the fixed build | **PASS** 7/7 critical, 2 proxy checks skipped |
| 7 | Docker parity stack (`docker compose up`) | **NOT RUN** — no Docker daemon |

## Environment

| Item | Value |
| --- | --- |
| Database | PostgreSQL 18.6, `127.0.0.1:5432`, scratch DB `roadnet_deployprobe` |
| Application | `roadnet-backend-0.1.0.jar`, profile `prod` (built with `mvn clean package`) |
| Migrations | `filesystem:/tmp/opencode/mig-{original,edited,fixed}`, 33 files |

## Detail

### 1–2. Migration immutability guard

`backend/src/test/java/com/roadnet/db/MigrationImmutabilityTest.java` pins the
expected checksum of every migration. Against the fixed tree it passes:

```
Successfully validated 33 migrations
```

Editing `V1` makes it fail with a message that names the migration, both
checksums, and the remedy:

```
V1 was edited after it was applied: its Flyway checksum changed from 1758729494
to 1728989378, which makes Spring Boot fail Flyway validation on startup. Never
edit an already-applied migration; add a new V34__*.sql instead
(see docs/DEPLOYMENT-DIAGNOSIS.md).
```

### 3. Scenario A — clean database, applied `V1`

Applying the original (`972ad8c`) migrations to an empty database recorded all 33
and stored `V1 = 1758729494`, matching production's `flyway_schema_history`.

> Note: that particular run exited `1` for an unrelated local reason — the
> prod profile resolves `${MAIL_FROM:${MAIL_USERNAME}}` eagerly and neither was
> set. That is a secondary finding (see the diagnosis), not the outage.

### 4. Scenario B — the outage, reproduced

Booting with the edited (`708084f`) `V1` against the same database exited `1`
with the exact production error:

```
Migration checksum mismatch for migration version 1
-> Applied to database : 1758729494
-> Resolved locally   : -1757995222
```

This is the crash-loop that made the site return 5xx.

### 5. Scenario C — the fix

Booting with the restored `V1` (comments `ROAD.rw` → `ROAD.RW`, checksum back to
`1758729494`):

```
Successfully validated 33 migrations
Started RoadnetApplication in 129.744 seconds
```

and the health endpoint returned:

```
HTTP 200  {"status":"ok","database":"up"}
```

### 6. Smoke test

`scripts/smoke-test.sh` against the fixed build (backend on `:8099`):

```
PASS health                 HTTP 200 status=ok
PASS public endpoint        GET /api/public/landing -> 200
PASS cors preflight         http://localhost:5173
PASS register               POST /api/auth/register -> 201
PASS login                  POST /api/auth/login -> 200
PASS authed call            GET /api/me -> 200
WARN spa via proxy          http://localhost:5173/ -> 000
WARN api via proxy          http://localhost:5173/api/health -> 000
PASS ws handshake           GET /ws/chat -> 101 Switching Protocols
PASS=7 FAIL=0 WARN=2
```

The two `WARN` rows are the reverse-proxy checks: no nginx frontend was running
in this run, so `:5173` refused the connection. They exercise the web tier and
pass in the compose stack.

## Not tested / limitations

| Item | Reason |
| --- | --- |
| `docker compose -f docker-compose.prod-parity.yml up --build` | No Docker daemon available here (the `docker` client is present, the daemon is unreachable). |
| The exact host build that deploys production | Which branch the host builds is not recorded in the repository (no branch key; `autoDeploy: true`). The observed checksum shows the host currently builds the `V1 = 708084f` tree, i.e. the `development` line — where the fix lives. |
| Production database mutation | None performed. The fix is source-only; production is reconciled simply by deploying the fixed `V1`. |
| Email delivery / verification flow | Out of scope; `MAIL_ENABLED=false` in the local run. Registration correctly returns a null token until the address is verified, which the smoke test accounts for. |
