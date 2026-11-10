# Individual Portal Expansion — Traceability Report

- **Commit:** `b9d0a0a` (deployment verified on this tree) · **Date:** 2026-10-16
- **Spec:** "MASTER SYSTEM PROMPT FOR CODEBASE EXPANSION" (Sections 1–11)
- **Method:** static trace of the existing codebase (controllers, migrations V1–V33,
  tables in a live PostgreSQL 18, frontend pages/components) plus the executed
  deployment smoke test. Status is **not** a claim of runtime verification unless
  a test is named.

Legend: **Implemented** · **Partial** · **Missing** (absent) · **Verified** (ran green)

## Current deployed state (baseline)

- Prod profile boots in 75 s; Flyway applied **33 migrations**, 124 tables, Hibernate `validate`.
- `scripts/smoke-test.sh` → **PASS=9 FAIL=0 WARN=0** (health, public API, CORS,
  register→login→/api/me, SPA via nginx, `/api` via proxy, WebSocket 101).
- Backend 349 tests / frontend 311 tests green (see `docs/ACCEPTANCE-TEST-REPORT.md`).

## Section-by-section traceability

### 1. Activity → Browse: Booking modal & streamlined first step — **Partial**
| Requirement | Status | Evidence |
|---|---|---|
| Interactive first step, steps wizard (plan/guests/review/payment) | Implemented | `frontend/src/components/booking/BookingModal.jsx` (steps, `booking-step-guests`), `bookingService.test.js` |
| Smart defaults (earliest date/slot, guest=1, Continue enabled) | Partial | Slot grid disables `past/full/closed` (line ~449) and guest stepper exists; no confirmed auto-preselect-earliest logic |
| Quick date chips / mini-calendar / live guest pricing | Partial | Guest stepper + slot cards + pricing exist; calendar/chips not confirmed |
| **Seat locking (~10 min holds, unique constraints)** | **Missing** | No hold/seat-hold table or code (repo-wide search empty) |
| Currency step + review + confirmation | Partial | Steps exist; currency step is Section 3 (see below) |
| **PDF receipt + QR ticket + `.ics` in My Bookings** | **Partial** | `.ics` string exists (`BookingModal.jsx:662`); **PDF/QR missing** |

## 2. Activity → City Hubs (replace "Community")
| Item | Status | Evidence |
|---|---|---|
| City Hub page, join/leave, counts | Implemented | `Hubs.jsx`, `CityHubController` (`/api/cities/hubs`), `HubMembershipService`, `V33__hub_memberships.sql`; `CityHubMembershipIntegrationTest` green |
| 3-per-row grid, default 6 + "Show more" | Implemented | `Hubs.jsx:538,548` (`HUB_PAGE_SIZE`, `filtered.slice(0, visible)`) |
| **Local licensed cover image + attribution (`city_hubs.cover_image`)** | **Missing** | No `city_hubs` table; no cover_image |
| **Server-side exclusion of member lists/avatars/people in hubs** | **Missing / violated** | `CityHubController` exposes `GET /{city}/people` and `memberCount` reads users (`CityHubController.java:73,154`) |
| "Community" wording replaced on Activity page | **Missing** | `Discover.jsx` still has `CommunityEvents`, `handleJoinCommunity`, "Featured community photos" (`Discover.jsx:1212,1399,1674`) |

## 3. Payment currency choice & immutable receipts — **Backend complete; UI in progress**

Backend support is added by `V34__currency_rates_and_receipts.sql`
(`currency_rates`, `receipts`, `receipt_number_seq`); the charged-currency FX lock is added by
`V35__payment_intent_fx_lock.sql` (`payment_intents.base_currency`, `base_amount_minor`,
`fx_rate`, `fx_locked_at`). Both are **deployed + verified live**.
Endpoints: `GET /api/currency/rates`, `GET /api/currency/quote`,
`GET /api/currency/convert?currency=&baseAmountMinor=`, `GET/POST /api/admin/currency-rates`,
`GET /api/receipts`, `GET /api/receipts/payment-intents/{intentId}`,
`GET /api/receipts/{number}/pdf`, `GET /api/receipts/verify/{code}` (public, QR target).
When `POST /api/payments/intents` is given `baseAmountMinor`, the gateway prices it in the chosen
currency and **locks that currency and rate on the intent**; the receipt then reports the locked
base amount and FX rate. Tests: `CurrencyRateServiceTest` (12), `ReceiptServiceTest` (7),
`ReceiptPdfRendererTest` (2), `PaymentGatewayServiceTest` (8),
`ReceiptEndpointIntegrationTest` (3) — green. The booking checkout now charges through
`POST /api/payments/intents` (server-priced, currency-locked) and My Bookings lists downloadable
receipts (`ReceiptsPanel`). Remaining: a live payment-provider key so intents can settle — the
deployed sandbox key is a dummy, so a real checkout stops with the provider's own error rather
than ever simulating a charge.
| Item | Status | Evidence |
|---|---|---|
| Currency step `$`/`FRW`/`€`, FRW default | Implemented | `PayCurrencyPicker.jsx` in the booking payment step, server-priced via `/api/currency/convert` |
| **`currency_rates` table + scheduled refresh + 15-min lock** | Implemented | `V34` + `CurrencyRateService` (15-min TTL), live `GET /api/currency/rates` |
| **Server-side PDF receipt (sequential no., breakdown, QR, rate)** | Implemented | `V34` + `ReceiptService`/`ReceiptPdfRenderer`, live `GET /api/receipts` |
| RWF integer money storage | Implemented | Wallet/payment code stores FRW integers (`WalletService`, `PaymentGatewayService`) |

## 4. Rewards → Wallets, top-up & withdrawals
| Item | Status | Evidence |
|---|---|---|
| Wallet engine, ledger, row locking, no negative balance | Implemented · Verified | `WalletService` (`SELECT … FOR UPDATE`), `WalletIntegrityIntegrationTest` (concurrent overdraw), `MoneyLedgerConstraintIntegrationTest` — green |
| Top-up / withdraw flows, idempotency, fee, minimums | Implemented · Verified | `WalletServiceTest` (idempotent withdraw, reserve-then-call), `wallet_withdrawals` |
| **Wallets sub-menu under Rewards** | **Missing** | `Wallet.jsx` exists but is **unrouted** (no `/wallet` in `App.jsx`) |
| Privacy toggle (eye), Top-Up/Withdraw buttons, searchable history + **CSV export** | **Partial/Missing** | History pieces exist; no wallet CSV, no eye toggle confirmed |
| **Real-time balance via `WalletBalanceChanged` WebSocket event** | **Missing** | No such event (repo-wide search empty) |
| Multi-step withdrawal approval (`pending→processing→completed/rejected`) + KYC | Partial | `wallet_withdrawals` + statuses exist; KYC gating not confirmed |

## 5. Rewards → Status ladder & tier benefits
| Item | Status | Evidence |
|---|---|---|
| Status ladder UI (Rookie→Road Star), badge visuals | Implemented | `RoadStatusLadder.jsx`, `RoadStatus.java`, `rewardsService.js`; `rewardsService.test.js` green |
| Animated guide + comparison table | Partial | Ladder exists; guide/table not confirmed |
| **`TierBenefitsService` enforced in booking engine (cashback, fee cuts, priority, cancellation)** | **Missing** | No `TierBenefits*` class; event discounts exist separately (`EventService` status discount) |

## 6. Rewards → Overview & catalogue cards
| Item | Status | Evidence |
|---|---|---|
| Cards + card instances | Implemented | `road_cards`, `road_card_instances`, `CardWalletService`, `RoadCards.jsx` |
| Licensed illustrations per card, occasions, sender reward points | **Missing/Partial** | No occasion categorisation or illustrations confirmed |
| **"Card Pass" subscription + `PaywallModal`** | **Missing** | Neither `CardPass` nor `PaywallModal` exists in the repo |
| Message customization / emoji / voice / scheduled delivery | **Missing** | Not found |

## 7. Passport & chat interactions
| Item | Status | Evidence |
|---|---|---|
| Virtual location pass + stamp history + expiry | Implemented | `passport_trips`, `PassportService`, `PassportController`, `Passport.jsx`; `PassportServiceTest` green |
| **Chat airplane every 20 messages (reduced-motion aware)** | **Missing** | No airplane code |
| **Interest-based city notifications on passport update** | **Missing** | `NotificationService` has no city targeting |

## 8. Preferences page & account settings
| Item | Status | Evidence |
|---|---|---|
| Preferences page + persistence + server validation | Implemented | `Preferences.jsx`, `CompatibilityService`, `PreferenceRepository`; `CompatibilityServiceTest`, `ProfileServicePreferencesTest` green |
| Animated category cards redesign | **Missing/Partial** | Current `Preferences.jsx`; category-card redesign not confirmed |
| **Optimistic UI + toast + notification-center entry on save** | **Missing/Partial** | Not confirmed |

## 9. Discover → Advertisement & topbar ticker
| Item | Status | Evidence |
|---|---|---|
| Accessible topbar ticker (pause-on-hover, reduced motion) | Implemented | `AnnouncementMarquee.jsx` (aria-pressed pause, reduced-motion fallback) |
| **Self-serve ad creation wizard + placements + currency pricing** | **Missing** | No adverts/ads table or controller |
| **Super Admin ad moderation queue** | **Missing** | Not found |
| Ad privileges via purchase/Platinum → else `PaywallModal` | **Missing** | `PaywallModal` absent |

## 10. Sidebar navigation & safety center
| Item | Status | Evidence |
|---|---|---|
| Safety Center (report/block/unmatch/safety info/my reports) | Implemented | `SafetyCenter.jsx`, `SafetyController`, `SafetyService`, `Report`/`ReportStatus`, `V20__report_status_lifecycle.sql`; `SafetyServiceTest` green |
| **Dedicated "Safety" sidebar category w/ sub-items** | **Missing/Partial** | Sidebar exists (`PortalSidebar`); dedicated Safety category not confirmed |
| **Report lifecycle timeline UI + escalation (reference/timeline)** | **Partial** | `Report` has `status`/`resolvedAt`; no reference-number/timeline entity |
| **Super Admin safety moderation queue (Super Admin module)** | Partial | `AdminSafetyController` exists; scope vs spec not confirmed |

## 11. Super Admin modules
| Module | Status | Evidence |
|---|---|---|
| Payments / withdrawals / reports / roles / privacy / content | Implemented (broad) | 30+ `Admin*Controller`s exist |
| **Currency rates admin** | **Missing** | Depends on Section 3 |
| **Ads moderation admin** | **Missing** | Depends on Section 9 |
| **`city_hubs` / cover-image admin** | **Missing** | No `city_hubs` table |
| **Tier-benefits admin** | **Missing** | Depends on Section 5 |

## Roll-up

| Section | Status |
|---|---|
| 1 Booking first step + seat lock + PDF ticket | Partial (seat lock + PDF missing) |
| 2 City Hubs | Partial (cover images + no-people rule + wording missing) |
| 3 Currency + receipts | Missing |
| 4 Wallets/top-up/withdraw | Partial (UI unrouted; events/CSV missing) |
| 5 Ladder + tier benefits | Partial (TierBenefitsService missing) |
| 6 Cards catalogue + Card Pass | Partial (CardPass + PaywallModal missing) |
| 7 Passport + chat animation | Partial (airplane + city notifs missing) |
| 8 Preferences | Partial (redesign + toasts missing) |
| 9 Ads + ticker | Partial (ticker built; ads missing) |
| 10 Sidebar + safety | Partial (category + timeline/ref missing) |
| 11 Super Admin | Partial (several modules missing) |

**Deployment readiness (current tree):** the system **builds and deploys green**
(prod profile, PostgreSQL 18, nginx proxy, 9/9 smoke). It is **not** yet
feature-complete against the expansion spec: Sections 3 and the ad/CardPass
sub-systems are absent, and several sections are partially built.
