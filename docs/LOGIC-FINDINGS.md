# Logic Findings — RoadNet Connect

**Phase 2 deliverable.** The detailed findings behind the ranked list in
`docs/LOGIC-RISK-REGISTER.md`. Each finding records the evidence (file:line), the
impact, and what was done. Numbers in the **Reg.** column refer to the ranked risks
in the register §6.

Legend: 🐞 likely defect · 🔧 hardening/testing gap · ❓ needs product answer.
Status: ✅ fixed and proven · 🟡 fixed, not yet independently re-proven · ⏳ open.

---

## Summary

| ID | Reg. | Kind | Finding | Status |
|---|---|---|---|---|
| F1 | #1 | 🐞 | Unauthenticated `/api/auth/send-test` open mail-send | ✅ |
| F2 | #2 | 🐞 | `transactions_type_check` omitted `WALLET_TOPUP` | ✅ |
| F3 | #3 | 🐞 | `wallet_ledger_entries_kind_check` omitted fee/refund kinds | ✅ |
| F4 | #4 | 🐞 | 35-char `txn_ref` for a `varchar(30)` UNIQUE column | ✅ |
| F5 | #5 | 🐞 | `wallet_withdrawals.payout_details` was `jsonb`, code uses text | ✅ |
| F6 | #7/#8 | 🐞 | `lockUser` row-lock returned `Object[]` → `ClassCastException` on every withdrawal/credit | ✅ |
| F7 | #7 | 🐞 | Two ledgers mirror `users.wallet_balance` | ⏳ |
| F8 | #8 | 🔧 | `users.wallet_balance` has no `>= 0` CHECK | ⏳ |
| F9 | #9 | 🐞 | `ScheduledReportEmailJob` non-idempotent, fixed delay | ⏳ |
| F10 | #10 | 🐞 | Subscription `plan` vs `subscription_plans.tier` vocabulary mismatch | ⏳ |
| F11 | #11 | 🔧 | `double` money in wallet/plans/events | ⏳ |
| F12 | #12 | 🔧 | Role enforcement entirely `@PreAuthorize` | ⏳ |
| F13 | #13 | 🔧 | Expiry schedulers mutate state with no idempotency guard | ⏳ |
| F14 | #6 | 🔧 | No `Clock` abstraction | ✅ |

The overriding finding: **the code was written against a Hibernate-managed schema,
not the Flyway schema production runs.** `ddl-auto=update` created whatever the
entities needed on the dev database, so F2–F5 were invisible locally and would fail
the instant they ran against a migrated database.

---

## Money & value flows

### F2 — `transactions_type_check` omitted `WALLET_TOPUP` ✅
- 🐞 **Impact:** no wallet top-up could ever commit; the insert violated the CHECK
  and rolled back the whole transaction.
- **Evidence:** constraint `transactions_type_check` `(V1__baseline.sql:2553)` allows
  `BOOKING_PAYMENT, REFUND, PAYOUT, SUBSCRIPTION`; `WalletService.java:163` writes
  `TransactionType.WALLET_TOPUP`.
- **Fix:** `V27__widen_wallet_enum_check_constraints.sql` adds `WALLET_TOPUP`.
- **Proven by:** `MoneyLedgerConstraintIntegrationTest`
  (`theTransactionsTypeConstraintListsWalletTopUp`, `aWalletTopUpTransactionRowCommits`,
  `aWalletTopUpIsPersistedThroughTheService`).

### F3 — `wallet_ledger_entries_kind_check` omitted fee/refund kinds ✅
- 🐞 **Impact:** cash-out fees (`WITHDRAWAL_FEE`), gift/platform fees
  (`PLATFORM_FEE_EARNED`) and refunds (`WITHDRAWAL_REFUND`) could not be booked;
  withdrawals failed at the database.
- **Evidence:** constraint last set in `V7__wallet_charged_likes.sql:42`;
  `CardWalletService.java:325` (`PLATFORM_FEE_EARNED`),
  `WalletWithdrawalService.java:131` (`WITHDRAWAL_FEE`), `:279` (`WITHDRAWAL_REFUND`).
- **Fix:** `V27` widens the kind CHECK.
- **Proven by:** `MoneyLedgerConstraintIntegrationTest.aCashOutBooksItsFeeToTheTreasuryLedger`.

### F4 — 35-char `txn_ref` for a `varchar(30)` UNIQUE column ✅
- 🐞 **Impact:** **no deposit and no withdrawal could persist** on a migrated DB.
- **Evidence:** `WalletService.java:161,290` built refs longer than 30 chars;
  column is `txn_ref varchar(30)` UNIQUE.
- **Fix:** code-side helper `WalletService.txnRef(prefix)` caps the reference at 30
  characters (the schema stays authoritative).
- **Proven by:** `MoneyLedgerConstraintIntegrationTest` (top-up + cash-out rows commit).

### F5 — `wallet_withdrawals.payout_details` was `jsonb`, code uses text ✅
- 🐞 **Impact:** no cash-out request could persist; reads/writes treated the column
  as a plain string.
- **Evidence:** `V17:56` declared `jsonb`; the `WalletWithdrawal` entity and service
  treat `payoutDetails` as text.
- **Fix:** `V28__wallet_withdrawal_details_as_text.sql` (`jsonb → text`, `USING
  payout_details::text`) and the entity now declares `columnDefinition = "text"`.
- **Proven by:** `MoneyLedgerConstraintIntegrationTest` (cash-out persists end to end).

### F6 — `lockUser` returned `Object[]`, cast to `User` threw ✅
- 🐞 **Impact:** **every withdrawal and every webhook credit failed** with
  `ClassCastException`; the wallet was effectively write-dead on the money paths.
- **Evidence:** `WalletService.java:482` — `createNativeQuery("SELECT * FROM users
  WHERE id = :id FOR UPDATE")` with no result type returns `Object[]` (one element
  per column); the `(User)` cast failed.
- **Fix:** pass the entity type —
  `createNativeQuery("SELECT * FROM users WHERE id = :id FOR UPDATE", User.class)`.
- **Proven by:** `WalletIntegrityIntegrationTest` (5/5): deposit idempotency,
  withdrawal reserve/complete, over-balance rejection, no overdraw under 20
  concurrent withdrawals, concurrent webhook credits.

### F7 — Two ledgers mirror `users.wallet_balance` ⏳
- 🐞 **Impact:** the real-money wallet (`transactions`) and the rewards wallet
  (`wallet_ledger_entries`) both appear to write the derived balance onto
  `users.wallet_balance`. Two writers to one column invites drift and lost updates;
  there is no single authoritative recompute.
- **Evidence:** register §3 item 5; `users.wallet_balance bigint NOT NULL` (`V1:2674`).
- **Next:** a reconciliation test that runs both ledgers and asserts the cached
  balance equals the ledger-derived balance. Depends on the product answer (F-questions).

### F8 — `users.wallet_balance` has no `>= 0` CHECK ⏳
- 🔧 **Impact:** defense-in-depth; a logic bug could persist a negative balance. The
  service currently rejects overdraw (proven by `WalletIntegrityIntegrationTest`),
  but the database does not enforce it.
- **Evidence:** `V1:2674`.
- **Next:** add `CHECK (wallet_balance >= 0)` in a new migration once the in-progress
  `V29..V32` sequence settles.

### F9 — `ScheduledReportEmailJob` non-idempotent ⏳
- 🐞 **Impact:** a fixed delay with no visible idempotency key can double-send after a
  restart or an overlapping run.
- **Evidence:** `service/ScheduledReportEmailJob.java:38`; register §4.
- **Next:** test the send-decision (should-send predicate) with `MutableClock`.

### F10 — Subscription `plan` vs `tier` vocabulary mismatch ⏳
- 🐞/❓ **Impact:** `subscriptions.plan ∈ {FREE, PLUS, PREMIUM}` (`V1:2433`) but
  `subscription_plans.tier ∈ {FREE, PLUS, GOLD, PLATINUM, PREMIUM}` (`V1:2404`). A
  `GOLD`/`PLATINUM` plan cannot be represented; any booking flow must silently
  collapse or fail.
- **Evidence:** `V1:2404` vs `V1:2433`.
- **Next:** product decision on the intended mapping before touching the code.

### F11 — `double` money ⏳
- 🔧 **Impact:** rounding drift; `Math.round` conversions before integer ledger writes.
- **Evidence:** `WalletService.minWithdraw` (`:107`, used `:217`), `SubscriptionPlan.price`
  (`PlanSubscriptionService.java:95`), `RoadEvent.price` (`EventService.java:204-205`).
- **Next:** migrate to `BigDecimal`/integer RWF with a focused round-trip test.

---

## Authentication & authorization

### F1 — Unauthenticated `/api/auth/send-test` open mail-send ✅
- 🐞 **Impact:** the single most urgent finding: any caller could make the server email
  a fixed OTP `123456` to an arbitrary address (live account-recovery bypass + open
  relay), with no rate limit.
- **Evidence:** `controller/AuthController.java:72`, `GET /api/auth/send-test`.
- **Fix:** gated behind `@Value("${roadnet.auth.send-test-enabled:false}")`; the
  handler is skipped (404) unless explicitly enabled. Documented in
  `application.properties`.
- **Proven by:** `AuthSendTestEndpointSecurityTest` (default profile → 404, real
  context) and `AuthSendTestEndpointEnabledTest` (enabled → reachable, fast MockMvc
  unit test). `EmailVerificationIntegrationTest` opts in via
  `@TestPropertySource(properties = "roadnet.auth.send-test-enabled=true")`.

### F12 — Role enforcement entirely `@PreAuthorize` ⏳
- 🔧 **Impact:** `SecurityConfig` has only a chain-level `permitAll` allow-list plus
  `anyRequest().authenticated()`. Any endpoint that forgets `@PreAuthorize` is
  implicitly open to every authenticated user.
- **Evidence:** `config/SecurityConfig.java`; roles `SUPER_ADMIN,
  TRUST_SAFETY_MODERATOR, CONTENT_MODERATOR, FINANCE_ADMIN, SUPPORT_AGENT,
  ANALYST_READONLY, USER`.
- **Next:** enumerate controllers and assert each privileged action per role.

---

## Time-based logic

### F14 — No `Clock` abstraction ✅
- 🔧 **Impact:** every timeout/expiry used `Instant.now()`/`LocalDateTime.now()`
  directly, making deterministic tests impossible.
- **Evidence:** earlier `grep java.time.Clock` → none.
- **Fix:** `config/ClockConfig.java` bean + `support/MutableClock.java`; the harness
  supplies a `@Primary MutableClock`.
- **Proven by:** `IntegrationTestSupportSmokeTest.clockStartsAtTheReferenceInstant`.

### F13 — Expiry schedulers mutate state with no idempotency guard ⏳
- 🔧 **Impact:** `RequestExpiryScheduler` (`0 0 * * * *`),
  `DivorceAutoAcceptScheduler` (`0 10 * * * *`) and
  `SubscriptionExpiryService.sweepExpiredSubscriptions` (`0 5 * * * *`) auto-mutate
  state; no idempotency guard is visible at the call sites.
- **Evidence:** register §2.2, §4.
- **Next:** with `Clock` now injectable, assert each sweep is safe to run twice and
  that the divorce/expiry orderings compose correctly (#23).

---

## Product questions (❓)

These need a human decision before code changes:

1. Which ledger is authoritative for the user-withdrawable balance? (relates to F7)
2. ~~Should `/api/auth/send-test` exist outside local dev?~~ **Resolved:** kept for
   developers but gated (`roadnet.auth.send-test-enabled`, default `false` → 404).
3. Intended mapping for `GOLD`/`PLATINUM` plans to `subscriptions.plan`. (F10)
4. Are the five scheduled jobs expected to be multi-instance safe?
5. Is `users.wallet_balance` the single source of truth or a cache?

---

## Test-infrastructure gaps (closed and open)

- ✅ Real-PostgreSQL Testcontainers harness + injectable `Clock` (`85ce250`).
- ✅ `IntegrationTestSupportSmokeTest` verifies the harness itself.
- ⏳ Test profile still inherits `ddl-auto=update`; the intended hardening is to set
  the test profile to `validate` so Flyway is the single schema authority and this
  whole class of drift (F2–F5) cannot recur silently.
