# Deployment diagnosis: the production 5xx / "Server error"

Status: **root cause identified, fixed and reproduced; not yet deployed.**
Scope: the backend container failing to start in production, which makes every
authenticated screen show the generic "Server error" banner.

## Symptom

Every page that calls the API shows the frontend's `SERVER_ERROR` state. The
frontend maps any HTTP response `>= 500` to `SERVER_ERROR`
(`frontend/src/api/client.js:108`), and the API tier was returning 5xx because
the backend process was not running. The host log showed the application exiting
non-zero during startup on every boot (a crash-loop), so the edge returned 5xx
for every request.

## Root cause

Flyway refused to start because the checksum of the **already-applied** `V1`
migration changed:

```
Migration checksum mismatch for migration version 1
-> Applied to database : 1758729494
-> Resolved locally   : -1757995222
```

`flywayInitializer` therefore failed, the Spring context failed to start, the
process exited `1`, and the host restarted it into the same failure.

### What changed

Commit **`73bf3ca`** (`feat(landing): ... & ROAD.rw brand sweep`) edited
`backend/src/main/resources/db/migration/V1__baseline.sql` after it had already
been applied to the production database. The edit touched **comments only** — the
DDL is byte-for-byte identical — but Flyway checksums the whole file, comments
included:

```
- -- ROAD.RW baseline schema (v1)
- -- This migration establishes Flyway as the owner of the ROAD.RW schema ...
+ -- ROAD.rw baseline schema (v1)
+ -- This migration establishes Flyway as the owner of the ROAD.rw schema ...
```

| Revision | Git blob of `V1__baseline.sql` | Flyway checksum |
| --- | --- | --- |
| Applied to production DB (as hosted) | `972ad8c` | `1758729494` |
| Current source after brand sweep | `708084f` | `-1757995222` |

`V1` was the only migration ever edited; `V2`..`V33` are identical across
branches and their checksums exactly match `flyway_schema_history`.

### Why it is BOM/line-ending independent

The checksum Flyway computed for every one of the 33 migrations is reproduced by
CRC-32 over the file with a leading UTF-8 BOM stripped and all line terminators
removed. So the removed BOM in `73bf3ca` was irrelevant; only the comment text
changed the checksum. This is why restoring the comment text — and nothing else —
is a complete fix.

### Why it only surfaced at deploy time

The database had `V1` recorded with checksum `1758729494` from the build that
first migrated it. Source control then moved on to `708084f`. Locally this was
invisible because local databases had been migrated with the same edited file;
against the production schema history it is fatal.

## Fix

Restore the two comment lines in `V1__baseline.sql` to their applied text
(`ROAD.RW`), returning the checksum to `1758729494`. No database write, no
history rewrite, no data loss.

The alternative — `flyway repair` (or updating `flyway_schema_history`) — was
**not** used: it mutates the production database and would silently accept any
future edit to an applied migration.

## Verification

Reproduced and verified end to end against a real PostgreSQL 18.6 and the real
prod profile (see `docs/DEPLOYMENT-TEST-REPORT.md` for raw output):

| Scenario | `V1__baseline.sql` | Result |
| --- | --- | --- |
| A — original (applied) | `972ad8c` | 33 migrations applied; `V1 = 1758729494` |
| B — edited (bug) | `708084f` | **exits 1** with the exact production error |
| C — fixed | restored comments | `Successfully validated 33 migrations`; `Started RoadnetApplication`; `GET /api/health` → `200 {"status":"ok","database":"up"}` |

A regression test (`backend/src/test/java/com/roadnet/db/MigrationImmutabilityTest.java`)
now freezes the checksum of every applied migration and fails the build if any of
them is edited again.

## Secondary findings (not the 5xx cause; worth fixing separately)

| Finding | Where | Impact |
| --- | --- | --- |
| `management.server.port=8080` is hardcoded (ignores `$PORT`) | `backend/src/main/resources/application.properties` | On a host that injects `PORT`, the actuator/management port does not follow it; can collide or expose an unexpected port. |
| `server.forward-headers-strategy` is never set | entire backend | Behind a reverse proxy the app ignores `X-Forwarded-For`/`-Proto`; per-IP rate limits collapse to the proxy's IP and generated absolute URLs use `http`. |
| CORS origins are not trimmed/normalised on `development` | `SecurityConfig` | A trailing space or slash in `CORS_ALLOWED_ORIGINS` silently breaks browser calls. A normalisation fix exists on `deployment` but has not reached `development`. |
| `roadnet.mail.from=${MAIL_FROM:${MAIL_USERNAME}}` resolves eagerly | prod profile | If both are unset the context fails to start. Set `MAIL_FROM` (or `MAIL_USERNAME`) in the environment. |

## Reproducing locally

Without Docker (used for the verification above): run a PostgreSQL 18, provide
the prod-profile environment variables, and point Flyway at a copy of the
migration directory, then swap `V1` between the two revisions.

With Docker: `docker compose -f docker-compose.prod-parity.yml up --build` runs
the real backend image (prod profile) against a real PostgreSQL 18 behind the
real nginx frontend, then `scripts/smoke-test.sh` exercises the deployed
surfaces.
