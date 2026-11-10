# Logic Risk Register — RoadNet Connect

**Phase 0 deliverable (read-only).** Produced by reading the codebase and its Flyway
migrations. No application code was modified to produce this document.

- Repo: `road-net-platform2` (Spring Boot 3.4 backend + React 18/Vite frontend)
- Backend root: `backend/src/main/java/com/roadnet`
- Schema: `backend/src/main/resources/db/migration/V1__baseline.sql` … `V26__notification_type_divorce.sql`
- Scope of this phase: inventory business logic, state machines, money/value flows,
  time-dependent logic, and the authorization surface, then rank the risks we must
  prove or disprove with real-Postgres tests in later phases.

Legend: 🐞 likely defect · 🔧 hardening/testing gap · ❓ needs product answer.

---

## 0. Resolution log

Every entry below was confirmed on a migration-built database by
`MoneyLedgerConstraintIntegrationTest` (real PostgreSQL via Testcontainers) and
then fixed. The fix that matters here is that a **pure-Flyway** schema (i.e.
production) rejects values the code writes; the local dev database was created by
Hibernate `ddl-auto=update`, which silently masked every one of these.

- ✅ **Confirmed + fixed (V27)**: `transactions_type_check` rejected
  `WALLET_TOPUP` → wallets could never be topped up.
- ✅ **Confirmed + fixed (V27)**: `wallet_ledger_entries_kind_check` rejected
  `PLATFORM_FEE_EARNED` / `WITHDRAWAL_FEE` / `WITHDRAWAL_REFUND` → cash-out fees,
  gift fees and refunds could not be booked.
- ✅ **Confirmed + fixed (code `WalletService.txnRef`)**: deposit/withdraw built a
  35-char `txn_ref` for a `varchar(30)` UNIQUE column → **no deposit and no
  withdrawal could persist** on a migration-built DB.
- ✅ **Confirmed + fixed (V28)**: `wallet_withdrawals.payout_details` was `jsonb`
  but every read/write treats it as plain text → no cash-out request could
  persist on a migration-built DB.
- ✅ **Confirmed + fixed (controller gate)**: `/api/auth/send-test` was an
  unauthenticated open mail-send (any caller could make the server email any
  address, and read the SMTP status). Now opt-in via
  `roadnet.auth.send-test-enabled`, **default off** (returns 404).

## 1. Module inventory

| Area | Package | Notable classes |
|---|---|---|
| Auth & identity | `com.roadnet` `controller`, `security` | `AuthController`, `SecurityConfig`, `CurrentUser`, `Jwt*` |
| Users / profiles | `service`, `model` | `User`, managed-profile spec |
| Events | `service`, `model` | `EventService`, `RoadEvent` |
| Subscriptions / plans | `service`, `model` | `PlanSubscriptionService`, `SubscriptionExpiryService`, `SubscriptionPlan` |
| Wallet (real-money) | `wallet` | `WalletService` (`WalletService.java`), `TransactionType` |
| Rewards / card wallet | `rewards` | `CardWalletService`, `WalletWithdrawalService`, `WalletLedgerKind` |
| Payments / gateway | `payment` | `PaymentGatewayService`, `PaymentIntent` |
| Requests (lifecycle) | `service` | `RequestExpiryScheduler`, request status machine |
| Trust & safety | `service/trust`, `config` | `OtpService`, `TrustSchedulingConfig`, divorce flow |
| Divorce / breakup | `service` | `DivorceAutoAcceptScheduler` |
| Reporting | `service` | `ScheduledReportEmailJob` |
| Notifications | `service`, `model` | notification types (`V26`) |

Package sizes: `model/` 176 · `controller/` 74 · `service/` 101 · `repository/` 91 ·
`dto/` 92 · `config/` 19 · `rewards/` 42 · `payment/` 19 · `wallet/` 7 · `security/` 5.

There are **two independent value ledgers** (see §3): the real-money wallet
(`wallet/WalletService`, table `transactions`) and the rewards/card wallet
(`rewards/*`, table `wallet_ledger_entries`). Both appear to cache a balance on
`users` (`users.wallet_balance`).

---

## 2. State machines

### 2.1 Subscription lifecycle
- `subscriptions.plan ∈ {FREE, PLUS, PREMIUM}` (V1:2433).
- `subscription_plans.tier ∈ {FREE, PLUS, GOLD, PLATINUM, PREMIUM}` (V1:2404).
- 🐞/❓ **Vocabulary mismatch**: plans are described with 5 tiers
  (`GOLD`, `PLATINUM`) while a subscription's own `plan` column only allows 3
  (`FREE`, `PLUS`, `PREMIUM`). A subscription cannot represent a `GOLD`/`PLATINUM`
  plan, so any plan booking flow that maps tier → plan must silently collapse or fail.
- Expiry driven by `SubscriptionExpiryService.sweepExpiredSubscriptions`
  (`service/SubscriptionExpiryService.java:55`) on cron `0 5 * * * *`.

### 2.2 Requests / divorce
- `RequestExpiryScheduler.sweepExpiredRequests` (`service/RequestExpiryScheduler.java:23`, cron `0 0 * * * *`).
- `DivorceAutoAcceptScheduler.sweepExpiredRequests` (`service/DivorceAutoAcceptScheduler.java:32`, cron `0 10 * * * *`).
- 🔧 The two schedulers auto-mutate request/divorce state with no injected clock and
  no idempotency guard visible at the call site.

### 2.3 OTP
- `OtpService.expireStaleRecords` (`service/trust/OtpService.java:209`, `fixedDelayString`).

### 2.4 Wallet transactions
- `TransactionType ∈ {BOOKING_PAYMENT, REFUND, PAYOUT, SUBSCRIPTION, WALLET_TOPUP}` (`model/enums/TransactionType.java`).
- 🐞 **`transactions_type_check` (V1:2553) omits `WALLET_TOPUP`.** `WalletService`
  writes `TransactionType.WALLET_TOPUP` (`wallet/WalletService.java:163`) via the
  payment gateway path (`payment/service/PaymentGatewayService.java:355`), but the
  DB CHECK constraint only allows `BOOKING_PAYMENT, REFUND, PAYOUT, SUBSCRIPTION`.
  A real wallet top-up therefore violates the constraint and rolls back the
  transaction. Needs a test that inserts a top-up through the service.
  ✅ **Fixed by V27 and verified** (`MoneyLedgerConstraintIntegrationTest`).

### 2.5 Wallet ledger kinds (rewards)
- `WalletLedgerKind ∈ {TOP_UP, CARD_SENT, CARD_RECEIVED, REDEMPTION, REFUND, PROFILE_LIKE, ADMIN_CREDIT, ADMIN_DEBIT, PLATFORM_FEE_EARNED, WITHDRAWAL_FEE, WITHDRAWAL_REFUND}` (`rewards/model/WalletLedgerKind.java`).
- DB `wallet_ledger_entries_kind_check` (last set in `V7__wallet_charged_likes.sql:42`)
  allows `TOP_UP, CARD_SENT, CARD_RECEIVED, REDEMPTION, REFUND, PROFILE_LIKE,
  ADMIN_CREDIT, ADMIN_DEBIT` — it **omits** `PLATFORM_FEE_EARNED`, `WITHDRAWAL_FEE`,
  `WITHDRAWAL_REFUND`.
- 🐞 `CardWalletService.writeLedger(..., WalletLedgerKind.PLATFORM_FEE_EARNED, ...)`
  (`rewards/service/CardWalletService.java:325`) and `WalletWithdrawalService` write
  `WITHDRAWAL_FEE` (`rewards/service/WalletWithdrawalService.java:131`) and
  `WITHDRAWAL_REFUND` (`:279`) — all three violate the CHECK. Withdrawals and
  platform-fee capture will fail at the database.
  ✅ **Fixed by V27 and verified** (`MoneyLedgerConstraintIntegrationTest`).

---

## 3. Money / value flows

1. **Real-money wallet** — `WalletService` (`wallet/WalletService.java`), table `transactions`.
   - 🐞 uses `double` for money: `minWithdraw` (`wallet/WalletService.java:107`, used `:217`), `Math.round` conversions.
   - `users.wallet_balance bigint NOT NULL` (V1:2674) — integral RWF, but no `>= 0` CHECK.
2. **Rewards / card wallet** — `rewards/*`, table `wallet_ledger_entries` (`delta bigint`, `balance bigint`).
   - `WalletWithdrawalService.WITHDRAWAL_FEE_PERCENT = 20` (`rewards/service/WalletWithdrawalService.java:47`); fee computed via `CardWalletService.feeFor`.
3. **Plans** — 🔧 `SubscriptionPlan.price` is `Double`; `PlanSubscriptionService` converts with `Math.round` (`service/PlanSubscriptionService.java:95`).
4. **Events** — 🔧 `RoadEvent.price` is `double`; `EventService` converts at `service/EventService.java:204-205`.
5. 🐞 **Double-cached balances**: both ledgers appear to mirror a derived balance onto
   `users.wallet_balance`. Two writers to the same column makes drift and lost-update
   bugs likely; no evidence of a single authoritative recompute.

---

## 4. Time-based logic

- 🔧 **No `Clock` abstraction anywhere** (`grep java.time.Clock` → none). Every timeout,
  expiry and "now" comparison uses `Instant.now()`/`LocalDateTime.now()` directly.
  This makes deterministic testing impossible today; later phases must inject a `Clock`.
- Five scheduled jobs, all on a single (uncustomized) Spring scheduler
  (`@EnableScheduling` in `config/TrustSchedulingConfig.java:13`):

  | Job | Location | Trigger |
  |---|---|---|
  | Subscription expiry | `service/SubscriptionExpiryService.java:55` | `0 5 * * * *` |
  | Request expiry | `service/RequestExpiryScheduler.java:23` | `0 0 * * * *` |
  | Divorce auto-accept | `service/DivorceAutoAcceptScheduler.java:32` | `0 10 * * * *` |
  | OTP sweep | `service/trust/OtpService.java:209` | `fixedDelay ${roadnet.otp.sweep-ms:600000}` |
  | Report email | `service/ScheduledReportEmailJob.java:38` | `fixedDelay ${roadnet.report.email-check-ms:300000}` |

- 🐞 `ScheduledReportEmailJob` uses a fixed delay with no visible idempotency key, so a
  restart or overlap can double-send. Needs a test around the send decision.

---

## 5. Authorization surface

- `config/SecurityConfig.java` defines only a chain-level `permitAll` allow-list plus
  `anyRequest().authenticated()`. **No role rules at the chain level** — all role
  enforcement relies on method-level `@PreAuthorize`.
- Roles (`Role` enum): `SUPER_ADMIN, TRUST_SAFETY_MODERATOR, CONTENT_MODERATOR,
  FINANCE_ADMIN, SUPPORT_AGENT, ANALYST_READONLY, USER`.
- Current user resolved via `security/CurrentUser.java`.
- 🐞 **`AuthController.sendTest`** (`controller/AuthController.java:72`, `GET /api/auth/send-test`)
  sends a fixed code `123456` by email and is **unauthenticated** and rate-limit-free.
  It is a live account-recovery bypass and an open mail relay to arbitrary addresses.
  This is the single most urgent finding.
- 🔧 Any endpoint that forgot `@PreAuthorize` is implicitly open to every authenticated
  user; later phases must enumerate controllers and assert each privileged action.

---

## 6. Top risks (ranked)

1. 🐞✅ **Unauthenticated `/api/auth/send-test`** sent a fixed OTP `123456` to any email (`AuthController.java:72`) — an open mail-send. Now gated by `roadnet.auth.send-test-enabled` (default off → 404). Fixed + tested.
2. 🐞✅ `transactions_type_check` omitted `WALLET_TOPUP` → wallet top-ups failed at commit (V1:2553 vs `WalletService.java:163`). Fixed in V27.
3. 🐞✅ `wallet_ledger_entries_kind_check` omitted fee/refund kinds → withdrawals & platform-fee capture failed (`V7:42` vs `CardWalletService.java:325`, `WalletWithdrawalService.java:131,279`). Fixed in V27.
4. 🐞✅ Deposit/withdraw built a 35-char `txn_ref` for `varchar(30)` UNIQUE → no deposit/withdraw could persist on a migration-built DB (`WalletService.java:161,290`). Fixed in code (`txnRef()`).
5. 🐞✅ `wallet_withdrawals.payout_details` is `jsonb` while code writes plain text → no cash-out request could persist (V17:56 vs entity+service). Fixed in V28.
6. 🔧 **No `Clock` abstraction** → all time-based logic untestable/determinism risk.
7. 🐞 **Two ledgers mirror `users.wallet_balance`** → drift / lost updates.
8. 🐞 **`users.wallet_balance` has no `>= 0` CHECK** (V1:2674) → negative balance possible.
9. 🐞 **`ScheduledReportEmailJob` non-idempotent**, fixed delay → duplicate emails.
10. 🐞 **Subscription tier/plan vocabulary mismatch** (`GOLD`/`PLATINUM` unreachable) (V1:2404 vs V1:2433).
11. 🔧 `double` money in `WalletService`, `SubscriptionPlan`, `RoadEvent`.
12. 🔧 Role enforcement entirely `@PreAuthorize`; any missing annotation is silently open to all users.
13. 🔧 Expiry schedulers auto-mutate state with no idempotency guard.
14. 🔧 Single-thread scheduler — one slow job delays/extinguishes all others.
15. 🔧 OTP sweep depends on `fixedDelay` and `now()` without injectable time.
16. ❓ Which balance column is authoritative for payouts/refunds?
17. ❓ Intended product behavior when a `GOLD`/`PLATINUM` plan is purchased.
18. ❓ Whether `/send-test` is meant to exist outside local dev at all.
19. 🔧 Refund path rounds via `double` before writing integer ledger rows.
20. 🔧 Withdrawal 20% fee math unverified against DB constraint (see #3).
21. 🔧 Payout flow writes `PAYOUT` (allowed) but no reconciliation with rewards ledger.
22. 🔧 No concurrency test around concurrent debit of a single wallet.
23. 🔧 Divorce auto-accept timing vs request expiry ordering unproven.
24. 🔧 Notification type added in V26 — verify all producers use allowed values.
25. 🔧 `permitAll` allow-list could be over-broad; needs enumeration.
24. 🔧 Existing 33 test files unknown-coverage; may mask regressions.
25. 🔧 Frontend e2e pins exact sample-data values that were previously gitignored — fragile.

---

## 7. Open questions (❓) — need product/human input before changes

1. Which ledger is authoritative for user-withdrawable balance?
2. ~~Should `/api/auth/send-test` exist in non-local environments?~~ **Resolved**:
   kept for developers but gated behind `roadnet.auth.send-test-enabled`
   (default `false` → 404), so it cannot be hit in a default deployment.
3. Intended mapping for `GOLD`/`PLATINUM` plans to `subscriptions.plan`.
4. Are the five scheduled jobs expected to be multi-instance safe?
5. Is `users.wallet_balance` supposed to be the single source of truth or a cache?

---

## 8. Proposed verification order (later phases)

- ✅ 2. Real-Postgres Testcontainers test drove a `WALLET_TOPUP` through the
  service and asserted the row commits — exposed #2, fixed in V27.
- ✅ 3. Same for `PLATFORM_FEE_EARNED` / `WITHDRAWAL_FEE` / `WITHDRAWAL_REFUND`
  (cash-out books its fee to the treasury ledger) — exposed #3, fixed in V27.
- ✅ 4. Injectable `Clock` + `MutableClock` introduced (`config/ClockConfig.java`,
  `support/MutableClock.java`). Now scheduled/expiry logic can be time-tested.
- ✅ 1. `/send-test` bypass gated (opt-in, default off) and covered by
  `AuthSendTestEndpointSecurityTest` (unauthenticated default → 404). 🐞
- ⏳ 5. Concurrency test on wallet debit + balance reconciliation between the two ledgers (#7, #8). 🔧

*Phase 0 approved; Phase 1 (test infrastructure) and the Phase 2 money-ledger
fixes are committed. Phase 2 continues with the remaining 🐞 items above.*
