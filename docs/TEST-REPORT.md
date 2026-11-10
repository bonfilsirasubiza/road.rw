# Test Report — RoadNet Connect

**Phase 2 deliverable.** Reports the real-PostgreSQL test work carried out so far,
the defects it exposed, and exactly what is proven as of the listed commits. It is
the companion to `docs/LOGIC-RISK-REGISTER.md` (the ranked risk inventory) and
`docs/TESTING.md` (how to run and write the tests).

- Repo: `road-net-platform2` (Spring Boot 3.4 backend + React 18/Vite frontend)
- Backend tests: **39 test classes** (`backend/src/test/java/com/roadnet`)
- Frontend tests: **39 test files**, 243 tests (`frontend/src`)
- Integration harness: `backend/src/test/java/com/roadnet/support`
- Image: `postgres:18-alpine` (real PostgreSQL via Testcontainers, never H2)

Legend: 🐞 likely defect · 🔧 hardening/testing gap · ❓ needs product answer.
Status: ✅ fixed and proven · ⏳ open.

---

## 1. Scope

Prove, on a schema built **only by the real Flyway migrations** (the schema
production runs), that the value flows, state machines and access boundaries in
the register hold. Phase 1 built the harness; Phase 2 is exercising it against the
ranked risks and landing fixes.

The single most important finding is structural: **a pure-Flyway schema rejects
values the application code writes.** The local dev database was built by Hibernate
`ddl-auto=update`, which silently created/altered whatever the entities needed, so
several "working" money flows were in fact broken on any migrated database.

---

## 2. How to run

Backend (must use `clean`; a stale `target/test-classes` produces spurious
`NoClassDefFoundError: ...$1`):

```bash
cd backend && mvn clean test
# targeted:
cd backend && mvn clean test -Dtest=WalletIntegrityIntegrationTest
```

Frontend:

```bash
cd frontend && npm test          # vitest (243 tests)
cd frontend && npm run lint
cd frontend && npm run build
cd frontend && npm run check:colors
```

Host uses rootless Podman; see `docs/TESTING.md` for the socket + Ryuk
prerequisites. Export `DOCKER_HOST=unix:///run/user/1000/podman/podman.sock` when
the API socket is not auto-detected.

---

## 3. Harness (Phase 1 — commit `85ce250`)

| Class | Purpose |
|---|---|
| `AbstractIntegrationTest` | Boots the app, `MockMvc`, the shared container, mocked `JavaMailSender`; injects `data`, `db`, `clock`, `mockMvc`, `jwtService`; `as(user)`/`tokenFor(user)`. |
| `PostgresTestContainer` | Single PostgreSQL container shared by the JVM. |
| `MutableClock` | `java.time.Clock` whose "now" the test controls (replaces `ClockConfig`). |
| `TestDataFactory` | Persists valid entities with unique username/email. |
| `DbAssert` | Raw-SQL assertions against **committed** rows. |
| `Concurrency` | Releases N tasks at the same instant to expose races. |
| `TestSupportConfiguration` | Supplies the test beans (`@Primary MutableClock`). |

`config/ClockConfig.java` adds the production `Clock` bean, so all expiry/timeout
logic can be time-tested without `Thread.sleep`.

---

## 4. Test inventory (this effort)

| Test class | Tests | Type | Proves |
|---|---|---|---|
| `support/IntegrationTestSupportSmokeTest` | 5 | integration | Flyway migrated the container; factory rows persist; JWT reaches the real filter chain; unauthenticated is rejected; clock is deterministic. |
| `wallet/MoneyLedgerConstraintIntegrationTest` | 4 | integration | A `WALLET_TOPUP` commit; a top-up through the service; cash-out books its fee to the treasury ledger; the `transactions_type` constraint lists `WALLET_TOPUP`. |
| `wallet/WalletIntegrityIntegrationTest` | 5 | integration | Deposit credited exactly once across duplicate webhooks; withdrawal reserves + completes; over-balance withdrawal rejected with balance intact; concurrent withdrawals never overdraw or lose an update; concurrent webhooks all credit. |
| `auth/AuthSendTestEndpointSecurityTest` | 1 | integration | `/api/auth/send-test` returns 404 under the default profile. |
| `auth/AuthSendTestEndpointEnabledTest` | 1 | unit (MockMvc) | The endpoint is reachable only when explicitly enabled. |
| `controller/EmailVerificationIntegrationTest` | 7 | integration | Email-verification flow; opts into `roadnet.auth.send-test-enabled=true`. |

The remaining 33 test classes are the pre-existing suite (services, payment, gmail,
security, etc.), run unchanged.

---

## 5. Results

| Suite | Result | Commit |
|---|---|---|
| Backend, full `mvn clean test` | **332 tests, 0 failures** | `9dc3662` |
| `MoneyLedgerConstraintIntegrationTest` | 4 / 4 pass | `b8865fb` |
| `WalletIntegrityIntegrationTest` | 5 / 5 pass | `43bc255` |
| Frontend `npm test` | **243 tests, 0 failures** (39 files) | `16568fd` |
| Frontend `check:colors` / `lint` / `build` | clean · 0 errors · success | `16568fd` |

> Note: after `43bc255` the working tree contains in-progress migrations (`V29..V32`)
> and code edits. The full backend suite was therefore **not** re-run on the current
> tree; the last full green run is the `9dc3662` figure above. Re-run
> `mvn clean test` once the in-progress work settles.

---

## 6. Defects found and fixed

| # | Register | Defect | Evidence | Fix | Verified by |
|---|---|---|---|---|---|
| 1 | #2 | `transactions_type_check` rejected `WALLET_TOPUP` → wallets could never be topped up. | `V1:2553` vs `WalletService.java:163` | `V27__widen_wallet_enum_check_constraints.sql` | `MoneyLedgerConstraintIntegrationTest` |
| 2 | #3 | `wallet_ledger_entries_kind_check` rejected `PLATFORM_FEE_EARNED` / `WITHDRAWAL_FEE` / `WITHDRAWAL_REFUND` → cash-out fees, gift fees, refunds could not be booked. | `V7:42` vs `CardWalletService.java:325`, `WalletWithdrawalService.java:131,279` | `V27` | `MoneyLedgerConstraintIntegrationTest` |
| 3 | #4 | Deposit/withdraw built a 35-char `txn_ref` for a `varchar(30)` UNIQUE column → no deposit/withdraw persisted on a migrated DB. | `WalletService.java:161,290` | Code: `WalletService.txnRef(prefix)` caps the ref to 30 chars. | `MoneyLedgerConstraintIntegrationTest` |
| 4 | #5 | `wallet_withdrawals.payout_details` was `jsonb` while every read/write treats it as text → no cash-out request persisted. | `V17:56` vs entity + service | `V28__wallet_withdrawal_details_as_text.sql` (`jsonb → text`, `USING ...::text`) + entity `columnDefinition = "text"`. | `MoneyLedgerConstraintIntegrationTest` |
| 5 | #1 | `/api/auth/send-test` was an **unauthenticated** open mail-send of a fixed OTP `123456` to any address, with no rate limit. | `AuthController.java:72` | Gate via `@Value("${roadnet.auth.send-test-enabled:false}")` → 404 when off. | `AuthSendTestEndpointSecurityTest` (404 default) + `AuthSendTestEndpointEnabledTest` |
| 6 | #7/#8 | `WalletService.lockUser` used an untyped `createNativeQuery("SELECT * FROM users WHERE id = :id FOR UPDATE")` → returns `Object[]`; the cast to `User` threw `ClassCastException` on **every withdrawal and every webhook credit**. | `WalletService.java:482` | Pass the entity class to `createNativeQuery(..., User.class)`. | `WalletIntegrityIntegrationTest` |

---

## 7. What is proven now

- A real `WALLET_TOPUP` and a cash-out (with fee + refund kinds) commit on a
  migration-built schema.
- Deposits are credited **exactly once** even when a webhook is delivered twice
  (balance asserted, not the status echo).
- A withdrawal reserves then completes; an over-balance withdrawal is rejected and
  leaves the balance intact.
- Concurrent withdrawals never overdraw the wallet and never lose an update.
- Concurrent webhooks all credit without lost updates (row lock + idempotency).
- The row-lock path (`FOR UPDATE`) works against real PostgreSQL.
- `/api/auth/send-test` is unreachable by default and only reachable when opted in.
- Frontend renders from a single typeface with no faded grey text (colors/lint/build/tests green).

---

## 8. Not yet proven / open

| Register | Item | Status |
|---|---|---|
| #8 | `users.wallet_balance` has no `>= 0` CHECK (latitude for defense-in-depth). | ⏳ blocked: a new migration number must follow the in-progress `V29..V32`. |
| #7 | Two ledgers both mirror `users.wallet_balance` → drift / lost updates. | ⏳ reconciliation test pending. |
| #9 | `ScheduledReportEmailJob` fixed delay, no idempotency key → duplicate emails. | ⏳ needs a send-decision test. |
| #10 | Subscription tier/plan vocabulary mismatch (`GOLD`/`PLATINUM` unreachable). | ⏳ needs product answer (#17). |
| #11 | `double` money in `WalletService`, `SubscriptionPlan`, `RoadEvent`. | ⏳ |
| #12 | Role enforcement entirely `@PreAuthorize`; unannotated endpoint is open to all users. | ⏳ needs controller enumeration. |
| #13 | Expiry schedulers auto-mutate state with no idempotency guard. | ⏳ `Clock` now available. |
| #16 | Which balance column is authoritative for payouts/refunds? | ❓ product answer. |

---

## 9. Commits

| Commit | Summary |
|---|---|
| `e54aac3` | Restore gitignored frontend data modules and repair repo metadata. |
| `a8f28ea` | Phase 0 logic risk register. |
| `85ce250` | Real-Postgres integration harness + injectable `Clock`. |
| `b8865fb` | Repair wallet money flows broken on a migration-built schema (V27, V28, `txnRef`, entity). |
| `9dc3662` | Gate the unauthenticated `/api/auth/send-test` hook. |
| `8e53d51` | Backend functional-audit hardening (divorce, referral, validation, telemetry). |
| `43bc255` | Map locked user row to entity in `lockUser` + `WalletIntegrityIntegrationTest`. |
| `16568fd` | Frontend: unify typography and the black/red text system. |

---

## 10. Reproduce a result

```bash
# the money invariant that caught the lock bug
cd backend && mvn clean test -Dtest=WalletIntegrityIntegrationTest
grep -h "Tests run" target/surefire-reports/*WalletIntegrity*.txt

# the schema the code writes against
cd backend && mvn clean test -Dtest=MoneyLedgerConstraintIntegrationTest

# the /send-test gate
cd backend && mvn clean test -Dtest='AuthSendTestEndpoint*'
```
