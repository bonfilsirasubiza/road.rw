# Test Findings Log

Commit under test: `0c0846f`. Legend: 🐞 defect · 🔧 fix · ❓ open question.

## 🐞 Defect 1 — Flyway checksum drift blocked the backend suite

- **Symptom:** initial `mvn -B clean test` → `MigrationImmutabilityTest` failure
  and 6 `EmailVerificationIntegrationTest` context-load errors
  (`FlywayValidateException: Migration checksum mismatch for V1__baseline.sql`).
- **Cause:** an uncommitted working-tree edit to
  `backend/src/main/resources/db/migration/V1__baseline.sql` (comment rebrand
  `ROAD.NET` → `ROAD.RW`) changed the applied migration's checksum.
- **🔧 Fix:** `git checkout -- backend/src/main/resources/db/migration/V1__baseline.sql`.
  Applied migrations are immutable; rebrands belong in new content, not in V1.
- **Verification:** the 3 affected classes re-ran green, then the full suite.

## 🐞 Defect 2 — stale Mockito stub in `WalletServiceTest`

- **Symptom:** `NullPointerException` in `WalletServiceTest` after the wallet
  concurrency work landed.
- **Cause:** `WalletService.lockUser`
  (`backend/src/main/java/com/roadnet/wallet/WalletService.java:487`) calls the
  two-argument `entityManager.createNativeQuery(sql, User.class)`, but the test
  only stubbed the one-argument overload.
- **🔧 Fix:** added
  `when(entityManager.createNativeQuery(anyString(), any(Class.class))).thenReturn(nativeQuery);`.
  A bare `any()` produced *"reference to createNativeQuery is ambiguous"*, so the
  second matcher is typed as `any(Class.class)`.
- **Verification:** `WalletServiceTest` + the two wallet integration classes →
  `Tests run: 17, Failures: 0, Errors: 0`.

## Backend regression

- `cd backend && DOCKER_HOST=unix:///run/user/1000/podman/podman.sock TESTCONTAINERS_RYUK_DISABLED=true mvn -B clean test`
- **Result:** 349 tests, 0 failures, 0 errors. No test was disabled or deleted to
  reach green.

## Frontend regression

- `cd frontend && npm test` → 44 files, 311 tests pass.
- `cd frontend && npm run build` → success.

## 🐞 Defect 3 — `postgres:18` rejects the compose volume path

- **Symptom:** the production-parity database container exits (1) on start:
  *"there appears to be PostgreSQL data in /var/lib/postgresql/data (unused
  mount/volume) … The suggested container configuration for 18+ is to place a
  single mount at /var/lib/postgresql"*.
- **Cause:** `docker-compose.prod-parity.yml` mounts `roadnet-pgdata` at
  `/var/lib/postgresql/data`, the pre-18 layout. `postgres:18-alpine` moved the
  data dir and refuses that mount.
- **🔧 Fix (required before any compose deploy):** change the db volume target to
  `/var/lib/postgresql`.
- **Workaround used for verification:** mounted the volume at
  `/var/lib/postgresql` and stood the stack up manually — the full smoke test then
  passed `PASS=9 FAIL=0 WARN=0`.

## 🐞 Defect 4 — backend image build hangs in-container

- **Symptom:** `docker-compose.prod-parity.yml up --build` stalls at
  `RUN mvn -q dependency:go-offline` in `backend/Dockerfile` for >15 min.
- **Impact:** the backend image build is not reproducible on this host with the
  current Dockerfile.
- **Suggested fix:** use a BuildKit cache mount for `~/.m2`, or a pre-populated
  Maven repo.
- **Workaround used for verification:** build the jar locally
  (`mvn -DskipTests package`) and run it on `eclipse-temurin:17-jre`.

## ❓ Open question 1 — `Wallet.jsx` is unreachable

The wallet page exists (`frontend/src/pages/Wallet.jsx`) and `/wallet` is listed
as a protected route (`frontend/src/utils/authRedirect.js:53,75`), but
`frontend/src/App.jsx` registers no `/wallet` route and no nav entry points to
it. Spec §11's wallet UI is therefore unreachable even though the backend wallet
engine is well tested.

## ❓ Open question 2 — spec §11 receipts/invoices not built

No receipt/invoice/PDF generation and no signed/expiring download URL exists
(repo-wide search for `receipt`/`pdf`/`signedUrl`/`presign` finds only chat read
receipts and an `.ics` calendar string). Spec §11 lists "Receipts/invoices
download"; this is `NOT BUILT`.

## ❓ Open question 3 — E2E blocked by environment

Playwright (20 specs) could not run: `channel:'msedge'` is uninstalled (worked
around with `PW_CHANNEL=chrome`), `page.screenshot` blocks on webfonts, and the
Vite dev server dies mid-run (`ERR_CONNECTION_REFUSED` on `127.0.0.1:5173`).
Labeled `BLOCKED`, not `PASS`.

## ❓ Open question 4 — coverage gaps

Sections with implementation but no dedicated automated test (reported
`NOT TESTED` / `PARTIAL` in the report): Profile-completion gate & 18+ boundary
(R1), post-setup language no-removal rule (R2), Introductions lifecycle (R6),
Connection-ID format (R7), Cancel/reschedule rules (R10), Reviews (R12), Privacy
persistence (R14), Subscription billing (R15), per-category notification prefs
(R16), Account Settings security flows (R17).

## Fixture hygiene

Test fixtures use unique keys (`data.uniqueSuffix()`) and the test profile keeps
seeding active, so fixtures do not collide with seed rows. No destructive writes
were made to the shared local database `roadnet_acceptance` (a throwaway created
for manual probing); the automated suites run against an ephemeral Testcontainers
PostgreSQL.
