# ROAD.rw — Full System Analysis & Handoff

**Purpose:** Complete technical analysis of the current `road-net-platform2` codebase, its known
defects (audited + live-verified), and a prioritized path to turn it into an advanced,
real-world-market product. Hand this file to Claude Code as the primary context/first prompt for
refactoring and hardening work.

**Generated:** 2026-09-12 · **Audit basis:** 5-phase production audit (all complete, see
`docs/AUDIT-REPORT-PHASE-0..5.md`), Strategy Alignment Changes 1 & 2 (complete,
`docs/STRATEGY-ALIGNMENT-REPORT.md`), dual-org reconciliation (complete, live-verified).
Debug database = `roadnet_platform2` on `localhost:5432`.

---

## 1. TL;DR

Monorepo full-stack **social / dating + marketplace platform** ("connect people, then connect
them to verified service experiences"):

- **Backend:** Spring Boot 3.4, Java 21 target (JDK 21 required to build), Maven, JPA/Hibernate
  (`ddl-auto`, **no Flyway**), PostgreSQL, JWT (jjwt 0.12), BCrypt, Spring Security + method
  security, WebSocket chat engine. 50 controllers, 55 services, 143 model classes, 74 repos,
  78 DTOs.
- **Frontend:** React 18 + Vite 5 + Tailwind 3.4, react-router 6, axios, lucide-react,
  in-browser AI photo person-detection (COCO-SSD). 132 JSX files, 20 JS files.
- **Vite dev server (`:5173`)** proxies `/api`, `/uploads`, `/ws` → backend `:8080`.
- Four product surfaces: **Individual portal** (discover/introductions/connections/moments/
  marketplace/subscriptions/safety), **Provider portal** (onboarding/listings/bookings/reviews/
  earnings), **Organization portal** (managed profiles/staff/listings/bookings/earnings/safety),
  **Admin portal** (~25 sections incl. users, media/identity moderation, match weights, discovery
  config, marketplace, bookings, payments, reviews, reports, safety, compliance, organizations,
  GDPR/privacy, subscriptions, notifications, content, analytics, admin users, system settings).

Audit result: the system is **functional end-to-end on seed data** and passes build + live smoke
tests, but it is a **demo-grade codebase**: no automated tests, no real email, no real payments,
no migration strategy, some stub/simulation paths, and a handful of genuine correctness gaps that
Claude Code should fix before any production deployment.

---

## 2. How to run (current, verified)

```bash
# JDK 21 is mandatory (system JDK 25 is JRE-only and breaks Maven)
export JAVA_HOME=/home/michel/.jdks/jdk-21.0.12.1+1
export PATH="$JAVA_HOME/bin:$PATH"

# PostgreSQL must be on localhost:5432 — db name: roadnet_platform2 (note: NOT "roadnet")
# Backend (:8080) — first boot auto-creates tables + seeds full demo dataset
cd backend
mvn spring-boot:run              # takes ~2-4 min; poll GET /api/health until {"status":"ok"}

# Frontend (:5173) — separate terminal
cd frontend
npm install
npm run dev                      # or "npm run build" for a static prod bundle
```

**Restarting the backend** (the mvn process tends to outlive the terminal): `for pid in $(lsof
-ti:8080); do kill $pid; done`, then relaunch **detached** or in a fresh terminal:
`( setsid mvn -q spring-boot:run </dev/null > /tmp/opencode/boot.log 2>&1 & )`.

**Demo credentials** (full tables in `docs/SEED-DATA.md`):

| Account | Password | Role |
|---|---|---|
| `admin@gmail.com` | `Admin@12345` | SUPER_ADMIN |
| `amara.diallo@example.com` | `Password123!` | Provider (ACTIVE, 2 live listings) |
| `amara.okeke@example.com` | `Password123!` | Client with live bookings/earnings |
| `idrissa.kone@example.com` | `Password123!` | AfroSafari org owner |
| `thabo.ndlovu@example.com` | `Password123!` | Jozi org owner (PENDING_VERIFICATION) |
| `lena.fischer@example.com` | `Password123!` | Provider (PENDING_VERIFICATION) |

Seed dataset: **45 users, 11 provider_profiles, 4 organizations, 14 listings, 19 availability
slots, 17 bookings**, plus verification submissions, safety reports, reviews, diaspora mappings.
Under the hood there is a **SeedPass123!** set for `DataSeeder` individuals and **Password123!**
for the portal `ProviderOrganizationSeeder` accounts.

---

## 3. Architecture & key flows

```
Browser (React SPA)  ──/api──▶ Spring Boot REST (:8080) ──▶ PostgreSQL (:5432, roadnet_platform2)
       └ Dynamic API base from VITE_API_URL (default same-origin /api via Vite proxy)
       └ /uploads (static), /ws (chat WebSocket) proxied to :8080
```

### Authentication & authorization
- Stateless **JWT** auth — `security/JwtAuthenticationFilter`, `JwtService` (jjwt 0.12), BCrypt.
- Login uses a single `identifier` field = **email or username** → `{ identifier, password }`.
- Method security via `@PreAuthorize` (roles: `SUPER_ADMIN`, `TRUST_SAFETY_MODERATOR`,
  `CONTENT_MODERATOR`, `SUPPORT_AGENT`, `MODERATOR`, `MEMBER`, `PROVIDER`,
  `ORGANISATION_AGENCY`, `USER`).
- **Suspended/banned users are blocked**: rejected at login (403) and their existing JWTs stop
  working immediately (401) — this was a critical fix in Phase 1.
- `CurrentUser.get().getId()` resolves the logged-in user in controllers; `CurrentUser` is set by
  the filter from the token.
- **Key invariant:** portal organizations are identified by **ownership** (`ownerUserId`), not
  by role; org owners are role `USER` in practice.

### Discovery / matching
- `CompatibilityService.calculate(a,b)` → 0–100 across 7 weighted categories (intention 25, geo 10,
  interests 15, lifestyle 15, languages 10, long-distance 5, other 20) with a per-category
  `breakdown` ("why we match" modal).
- `DiscoverService` → pool filtering (complete+discoverable, exclude self, bidirectional blocks,
  already connected / pending introductions) → ranking with `compatibility + fairnessBoost`
  (0–20 for never-shown / stale, persisted `lastShownAt`) → **guaranteed ≥3 candidates** per login
  (widens pool if needed). Page `size` capped at 6.
- Admin has match-weights config, compatibility spot-check, geo-modes, diaspora mappings.

### Marketplaces + verification (Strategy Change 1 — shipped)
- Two operational entities with **cumulative tiered verification**:
  - enum `ProviderVerificationTier`: `NONE → PHONE_VERIFIED → EMAIL_VERIFIED →
    IDENTITY_VERIFIED → COMMUNITY_TRUSTED` (ordinal/cumulative — **never reorder**).
  - column `verification_level` on `provider_profiles` and `organizations`. Self-service
    `PUT /api/provider|organization/verification/phone|email|identity` (identity creates a
    PENDING submission; tier granted only by admin approve → `IDENTITY_VERIFIED`; orgs
    auto-derive identity from an APPROVED doc).
  - `COMMUNITY_TRUSTED` is **reserved only — never granted** (future reputation program).
- Listings: fixed **non-sexual** category taxonomy (Wellness, Massage, Couple Experience,
  Events, Social Activities, Travel Experiences, Cultural Experiences); listings have
  PENDING_APPROVAL / ACTIVE / SUSPENDED / etc.; admin approves/rejects.
- `ProviderType` enum is `INDIVIDUAL | ORGANIZATION` (STANDALONE was removed — onboarding
  returns 400 on it).

### Bookings / earnings / reviews
- Bookings confirm/decline/complete, slot-locking, scoped per provider profile (org side locks
  per managed profile). Earnings computed from COMPLETED bookings; balances realized as mock
  payouts. Road Wallet (monetary) is **structurally separated from any future Road Points**
  by design (Strategy Change 2 — read the doc comments on `Payout`, `PaymentMethodConfig`).
- Several endpoints are **client-simulation stubs** (see §6).

### Chat
- Backend WebSocket chat: `websocket/ChatWebSocketHandler` (JWT auth, verifies mutual
  **Connection** before messaging) + `ChatController`, `ChatEventService`. Live push-ready.
- Spec: `ROAD-NET_Connected_Chat.md`. **No full chat UI page exists yet** — wire it up.

### Admin moderation surface (post dual-org reconcile)
- **Org moderation is canonical on the portal `organizations` table**: `AdminOrganizationService`
  maps `businessName→orgName`, `ownerUserId→owner`, `members` = count of
  `provider_profiles.organization_id`, statuses `PENDING_VERIFICATION / ACTIVE / SUSPENDED
  / REJECTED` (REJECTED added to `model/organization/OrganizationStatus`). approve→ACTIVE,
  reject→REJECTED, suspend→SUSPENDED; a REJECTED org is hard-blocked from portal operations
  (`409 "Organization is REJECTED and cannot manage profiles"`).
  - **Schema note:** existing DBs need the `organizations_status_check` CHECK constraint manually
    relaxed to include `'REJECTED'` (`ddl-auto=update` never edits constraints).
- Provider verify/reject, listing approve/reject, managed-profile approve/reject operate on the
  **real** `ProviderProfile` rows.
- `AdminUserController` includes a `GET /admin/users/countries` endpoint returning a `List<String>`
  of distinct **names only**; the admin UI no longer uses it (it now renders flag+name from the
  public countries catalog) — safe to remove/upgrade.

### Country/flag UX (latest work — shipped)
- All country **selects** now show flag + name: `CountrySelect` (setup wizard, onboarding,
  admin create-account), `CountryCodeSelect` (flag + code + name), Admin→Users country filter,
  Admin→Discovery Config diaspora mapping selects (backend `taxoRow` now emits `flag`),
  provider org onboarding replaced free-text inputs with `CountrySelect`.
- `GET /api/countries` is auth-gated (any logged-in consumer OK); catalog = ~40 countries
  (flag emoji, ISO code, phone code) + seeded cities.

### Reward economy (Strategy Doc §3, §5–§8, §10, §13 — shipped 2026-09-13)
- New package `com.roadnet.rewards.{model,repository,service,controller}` — full engine:
  Road Points ledger (`points_transactions`), Road Status tiers (Rookie→Road Star),
  Road Wallet (`wallet_ledger_entries` + `users.wallet_balance`), Road Cards
  (`road_cards` catalogue x12 + `road_card_instances` values RWF, send/accept/withdraw),
  Road Events (`road_events` x6 + `event_bookings` + venue QR check-in → +20 pts),
  Boosts (`boosts`, 24h), Missions (`missions` x8 with claim flow), Badges
  (`reputation_badges`: Gentleman/Generous/Wealth, behavior-derived), quality referrals
  (`users.referral_code` / `referred_by_id`: +15 on referred-identity-verified, +50 on
  referred-paying). `users.points_balance` stores the non-cash points total.
- Points are **anti-gamed**: every award is idempotent on `(action, refType, refId)`;
  meaningful-interaction awards are capped daily per recipient.
- **Strategy hooks wired** (earn where the spec says earn): `ProfileService.completeProfile`
  +10, `ProviderService.markPhoneVerified` +10, `MarketplaceService.verifyProvider` +30 +
  referrer credit, `AdminUserService.verify` (PHONE +10 / ID +30 + referrer credit),
  `IntroductionService.sendIntroduction` +3 / `acceptIntroduction` +5 both, 
  `provider.ReviewService.simulate` rating≥4 +10, `AdminSubscriptionService` paying tier +50.
- Admin surface `AdminRewardsController` `/api/admin/rewards/*` (dashboard, points/wallet
  ledgers, cards, events) + `frontend/src/pages/admin/rewards/RewardsAdmin.jsx` at
  `/admin/rewards` (roles SUPER_ADMIN/FINANCE_ADMIN/ANALYST_READONLY).
- Portal surface `RewardsController` `/api/rewards/*` + pages `/rewards` (hub: status,
  missions, referrals, history, rules), `/rewards/cards` (catalogue, send w/ recipient
  search, accept, wallet top-up), `/rewards/events` (book, QR check-in, my bookings).
  Portal sidebar `Rewards` entry added.
- **Live-verified** (2026-09-13, amara + camille): top-up, recipient search, send card
  (10k), accept (credit), mission claim (+20), boost, booking + QR check-in (+20),
  badges recompute (Generous/Wealth), referral summary. Owner demo seed: amara starts
  with 20 pts / ₣100k wallet / referral `ROADAMARA`.

---

## 4. Repository map (what lives where)

```
backend/src/main/java/com/roadnet/
├── config/        SecurityConfig, WebSocketConfig, seeders (ordered CommandLineRunners),
│                  AdminSeeder, SystemSettingsSeeder, ProviderOrganizationSeeder, DataSeeder,
│                  ReferenceDataSeeder, CitySeeder
├── controller/    50 controllers — Auth, Me, Discover, Connection*, Introduction*, Moment*,
│                  Chat, Subscription, Provider/Organization sub-packaged controllers, 20+ Admin*
├── service/       55 services — AuthService, RegisterService, UserService, DiscoverService,
│                  CompatibilityService, MatchingService, MarketplaceService, OrganizationService,
│                  provider/ (Booking/Review/Payout/Earnings), Admin* (Users, Dashboard, Org, …)
├── model/         143 classes — User, Country, City, Language, Interest, Preference, Connection,
│                  IntroductionRequest, Moment, Notification, Subscription, SafetyReport,
│                  organization/ (Organization, OrganizationStatus, OrganizationMember, …),
│                  provider/ (ProviderProfile, ProviderVerificationTier, ProviderStatus, Payout,
│                  PaymentMethodConfig, Listing, AvailabilitySlot, Review, …), IdentityVerification*,
│                  OrganizationAccount (legacy, orphaned), enums/
├── repository/    74 Spring Data repos
├── dto/           78 request/response DTOs
├── security/      JwtService, JwtAuthenticationFilter, SecurityUser, CurrentUser
├── websocket/     ChatWebSocketHandler, WebSocketConfig
├── exception/     ApiException + GlobalExceptionHandler (401/403/404/409/422 mapping)
└── resources/     application.properties (dev), application-prod.properties (fail-fast), .env.example

frontend/src/
├── App.jsx            route map (public → auth → /setup wizard → app shell → portals)
├── api/               client.js (token interceptor), auth.js, admin.js, provider.js, organization.js
├── components/        shared UI (AuthLayouts, Selects, Modal, Drawer, StatusBadge, Avatar,
│                      CountrySelect, CitySelect, CountryCodeSelect, ProtectedRoute,
│                      provider/ProviderUI, setup/ wizard steps, AdminPortalLayout, …)
├── pages/             Landing(Home), Login, Register, Signup, ForgotPassword, Discover, Moments,
│                      Profile, Introduction, Connection, Marketplace, Subscription, Notifications,
│                      Settings, SafetyCenter, admin/ (~25), provider/ (ProviderOnboarding,
│                      ProviderDashboard, MyListings, MyBookings, MyEarnings, MyReviews,
│                      SafetyCenter…), organization/ (OrganizationOnboarding, OrganizationDashboard,
│                      ManagedProfiles, OrganizationListings, OrganizationAvailability,
│                      OrganizationBookings, OrganizationEarnings, OrganizationReviews,
│                      OrganizationStaff, OrganizationSafety)
├── context/           AuthContext, ToastContext (AuthProvider, ThemeProvider)
├── utils/             personCheck.js (COCO-SSD photo person detection), phoneValidation.js,
│                      validation.js
└── constants/ lib/ layouts/ theme/ data/ hooks/ config/
```

---

## 5. What is already solid (verified, keep)

1. **Auth security core**: BCrypt, jjwt 0.12 verify-with, JWT filter, 401/403/404 mapping,
   age≥18 registration gate (enforced when `dob` supplied at register, and always at profile
   completion), suspends kill active tokens, username/email
   availability checks.
2. **Secrets hygiene**: JWT secret + DB password are env-sourced; `prod` profile has **no
   defaults** and **fails fast** on missing env; `.env.example` documents them; `ddl-auto=validate`
   in prod.
3. **Strategy Change 1** tiered provider/org verification — cumulative model, admin-wiring, org
   auto-derivation, dedicated frontend panel + public boolean pill + admin column. Fully
   live-tested, seed restored.
4. **Org moderation + portal are unified** on the `organizations` table (the dual-org divergence
   is resolved; the legacy `organization_accounts` table is now dead weight).
5. **Vite proxy, production build**, seeders idempotent-by-group, deterministic demo data.
6. **Scoped org staff** authorization flows (owner/manager full roster, staff scoped) with 403
   enforcement.
7. **404/403 instead of 500** on unknown routes and denied access (Phase 1 fix).
8. **Register data persistence**: dob/gender/country/city/languages/maritalStatus/profession/bio
   all persisted.
9. **N+1 reductions** in Discover/Compatibility (batched blocks, single-pass scoring).

---

## 6. Known gaps / things "not working well" (the real handoff punch-list)

Each item is grounded in the audit/live work. Claude Code should treat this as the fix list.

### Correctness / functional gaps
1. **Zero automated tests.** `src/test` is empty (backend), no frontend test setup. Everything
   is verified by hand-rolled HTTP smoke tests. → Add JUnit/Testcontainers service tests + a
   seed-state regression suite that asserts 45/11/4/14/19/17 and restores state.
2. **No password reset backend.** `/forgot-password` is a generic success page; there is **no**
   reset/password-change API and no email. Real-world blocker.
3. **Email is a logging stub.** `MailService` only logs "would send". Acceptance emails, reset,
   verification, notifications are fake. → SMTP (e.g. Resend/SES) provider, templates, queuing.
4. **No real payments.** Earnings are computed; "payouts" are mock. No payment method capture,
   no charge/authorize, no payouts API, no PCI surface. → Real PSP integration and a proper
   Road Wallet ledger.
5. **Client-simulation stubs in the provider track** (flagged in code at `BookingController`,
   `BookingService`, `ReviewService`, `BookingRequest`): bookings/reviews can be created
   **on behalf of clients** by provider-side sim endpoints. These are TEMP paths — must be
   replaced by the client track's own booking/review flows.
6. **Chat has no UI.** Backend WS chat works and is Connection-gated, but no page consumes it.
   `Connection.jsx`/`Profile.jsx` don't expose messaging.
7. **Signup legacy page** (`/signup`, `Signup.jsx`) still routed and posts `displayName` without
   `username`/`confirmPassword`. It was repaired to work, but it duplicates `/register` and is a
   maintenance liability. Consolidate to one onboarding flow.
8. **Provider / org self-registration doesn't exist** — portal accounts are only created via the
   seeder or admin "Add account". There is no public provider/org signup + verification UX.
9. **Residual N+1:** `DiscoverService.determineInteractionStatus` still runs ~4 lookups per
   candidate. Fine at demo scale; batched query needed at real scale.
10. **`organization_accounts` + `OrganizationAccount` + `OrganizationMember` (legacy)** remain in
    the schema/code after the dual-org reconcile. Dead weight; migrate/drop deliberately (ensure
    nothing imports them). `AdminAccountCreateService` still writes BOTH a portal `Organization`
    and a legacy `OrganizationAccount` row at "Add organization" time — keep the portal write,
    delete the legacy write.
11. **Uploads are local-disk only** (`roadnet.uploads.dir` default `${user.dir}/uploads`) with 50MB
    multipart caps. No object storage, no CDN, no virus scanning, no image resizing pipeline.
    (COCO-SSD person-check is client-side only.)
12. **No rate limiting** on auth endpoints (login/register/verify) — brute-force/abuse surface.
13. **No audit trail UI/export** — `AuditService` records events, but there's no admin query UI
    or export for the ORG_APPROVE / ACCOUNT_CREATE / etc. events.
14. **Fixed, tiny country catalog** (~40) and cities table seeded once (only runs while empty).
    Real-world needs full ISO dataset + geocoding + address fields.
15. **`Alarm`/notification delivery** — need to confirm real in-app/WS delivery; email side is
    the stub above. (Check `NotificationService` — it persists notifications; delivery channel
    to email/WS pending.)
16. **No CI/CD, no Docker compose, no migrations** — deployment is "run Maven on a box".
    Flyway is disabled and Hibernate owns the schema.
17. **No observability**: no structured request logging middleware, no metrics endpoint, no
    tracing, no health/readiness depth beyond `/api/health` (`{"status":"ok"}`).

### Architecture / production-readiness gaps
18. **Monolith is fine; modules are not.** 143 models / 55 services in one package tree —
    refactor into modules (auth, identity, matching, marketplace, bookings, wallet, admin,
    chat, notifications) with explicit ports (interfaces) so the market features can grow.
19. **No pagination/query-index audit** across admin list endpoints beyond users.
20. **JWT in localStorage** (frontend) — XSS-recoverable. Consider httpOnly cookie + CSRF once
    the app grows; document the trade-off.
21. **No localization/i18n.** Hard-blocker for a global market. All strings inline.
22. **No GDPR/DPA tooling** beyond a privacy page and some admin governance sections — need
    delete/export ("right to erasure") endpoints that actually run full account removal +
    audit.
23. **Rate of change on enums**: `OrganizationStatus` got a literal CHECK constraint that must be
    manually relaxed per-DB — an argument for **Flyway** migrations so constraints/columns are
    versioned.
24. **Hardcoded seed passwords** (`Password123!`, `SeedPass123!`, `Admin@12345`) — acceptable for
    dev, must be env-overridable and off in prod (AdminSeeder already logs email only).

### Business/product direction (see §8 for a roadmap)
25. Road Points engine, Road Status, Road Cards, events/QR check-in, Boost, referrals,
    subscriptions tiers — all **out of scope by design** (see `STRATEGY-ALIGNMENT-REPORT.md`).
   `COMMUNITY_TRUSTED` is reserved but never granted. Market-readiness will proceed item by item.

---

## 7. Key API surface (canonical; full detail in `docs/API-CONTRACT.md`)

**Auth & me:** `POST /api/auth/register` · `POST /api/auth/login` (identifier) ·
`GET /api/auth/check-username|check-email` · `GET/PUT /api/me` · `POST /api/me/profile-image|
background-image` (multipart) · `POST /api/me/profile/complete`.

**Individual:** `GET /api/discover` · `POST /api/introductions` · connection & oversights ·
`POST /api/safety/block` · moments, media, subscription, notifications, marketplace.

**Provider:** onboarding (`providerApi.onboard/authorize`), verification
(`PUT /api/provider/verification/phone|email|identity`, `GET .../status`), listings + slots,
bookings (confirm/decline/complete), reviews, earnings & payouts, safety.

**Organization:** onboarding, verification (`/api/organization/verification/...`), managed
profiles (add/suspend/reactivate/reassign/delete), listings+availability on behalf, bookings,
reviews, earnings, staff, safety.

**Admin (role-gated):** `/api/admin/dashboard/*` · `/api/admin/users*` ·
`/api/admin/providers/{id}/verify|reject` · `/api/admin/listings/{id}/approve|reject` ·
`/api/admin/organizations` (list/members/{id}/approve|reject|suspend, managed-profiles
approve/reject) · media/identity moderation · match weights · geo modes ·
`/api/admin/discovery/*` (diaspora-mappings, taxonomy with `flag`) · payments · reports · safety ·
compliance · privacy · subscriptions · notifications · content · analytics · system settings ·
`SystemSettingsController.createAdminUser` → `AdminUserService.createAdminAccount`.

**Infra:** `GET /api/health`, `/uploads/**`, `/ws` (chat).

---

## 8. Recommended roadmap to a real-world-market build (priority order)

Phase out the demo seams first, then grow features. Suggested Claude Code task order:

**A. Make it deployable & trustworthy (foundation)**
1. Add a CI pipeline (build + lint + test gate), Docker (Compose for postgres+app) and a proper
   deploy target (exported JAR + systemd/container, not `mvn spring-boot:run`).
2. Introduce **Flyway** as the schema owner (baseline current schema, then versioned
   migrations — fixes the CHECK-constraint trap and makes columns like `verification_level`,
   `status` versioned). Keep `ddl-auto=none` in prod.
3. Real email provider (templates: welcome, accept, reset, verify notifications) via an
   `EmailSender` port — replace the `MailService` stub.
4. Object storage + CDN for uploads with server-side image checks; keep COCO-SSD client check
   as UX only.
5. Structured logging (request IDs), `/actuator/health` + readiness, basic metrics.
6. Rate limiting on auth + verification (in-memory → Redis-backed).

**B. Close functional holes**
7. Password reset + change flow (email token, expiry, reuse detection) and unify `/register`
   vs `/signup`.
8. Replace all `TEMP client-simulation` booking/review stubs with the real client-track flow.
9. Build the chat UI (WS authed, Connection-gated) and in-app notification shell.
10. Public provider/org onboarding+verification journey (account → docs → admin review → ACTIVE).
11. Full account: data-export / GDPR deletion endpoints wired to the admin privacy section.
12. Batch remaining Discover interaction-status queries; add pagination/index audit on admin lists.

**C. Money engine**
13. Real Road Wallet: payments capture + payouts via a PSP, immutable ledger entries, payout
    batches, tax forms, receipts. Keep it **structurally separate from Road Points** (per
    Change 2 guardrail).

**D. Market features (the "advanced" layer, in scope in future passes)**
14. Road Points engine (issue/redeem/history) — designed against the wallet separation rule.
15. Road Status tiers, Road Cards, events + QR check-in, Boost, referrals, subscription tier
    changes, nudge/introduce timers, group/IC-chat, moderation bots for the marketplace.
16. i18n, full ISO country dataset + geocoding, mobile-ready (PWA/Capacitor), multi-currency.

**Guardrails baked in:** loyalty ≠ money; verification tiers are ordinal-immutable; the admin and
portal org surfaces must stay on ONE entity (portal `organizations`); role-based, not
ownership-based auth must never gate org identity.

---

## 9. Configuration reference

| Key | Default | Env var | Notes |
|---|---|---|---|
| datasource url | `jdbc:postgresql://localhost:5432/roadnet_platform2` | `DB_URL` | |
| datasource user/pass | `postgres` / `postgres` | `DB_PASSWORD` | never commit real creds |
| `roadnet.jwt.secret` | dev fallback in `application.properties` | `JWT_SECRET` | prod requires it |
| `roadnet.jwt.expiration-ms` | 86400000 (24h) | — | |
| CORS origins | `http://localhost:5173` | `CORS_ALLOWED_ORIGINS` | prod must set it |
| `roadnet.uploads.dir` | `${user.dir}/uploads` | — | override in prod |
| `spring.jpa.hibernate.ddl-auto` | `update` (dev) / `validate` (prod) | — | see §8 A2 |
| profile | — | `SPRING_PROFILES_ACTIVE=prod` | fails fast without secrets |

---

## 10. Pointers for continuing the work

- `docs/README.md` — the full product/feature guide (auth, wizard, portals, compat algorithm).
- `docs/API-CONTRACT.md` — end-to-end JSON contracts (register/login/verification/admin/org).
- `docs/SEED-DATA.md` — every demo account + dataset volumes.
- `docs/AUDIT-REPORT-PHASE-0..5.md` — original findings and what was already fixed/verified.
- `docs/STRATEGY-ALIGNMENT-REPORT.md` — Change 1 (tiers) + Change 2 (wallet separation),
  out-of-scope list.
- `docs/DESIGN-SYSTEM.md` — tokens/components for the frontend.
- `ROAD-NET_Connected_Chat.md`, `ROAD-NET_Individual_Portal_Spec.md`, and
  `ROAD-NET_Master_Development_Prompt_...md` — the original product visions (chat, portal,
  master spec) — reuse as product requirement source; **do not** let them drift from the
  implementation as you refactor.

---

## 11. Fast "does it still work?" regression checklist

Run these before/after changes (current passing state recorded 2026-09-12):

1. `export JAVA_HOME=/home/michel/.jdks/jdk-21.0.12.1+1` → `cd backend && mvn -q compile` clean.
2. `cd frontend && npm run build` SUCCESS (allow "chunk > 500 kB" warnings only).
3. Backend boots; `GET /api/health` → 200 `{"status":"ok"}`.
4. Login admin (`admin@gmail.com`/`Admin@12345`), provider (amara), org owner (idrissa kone),
   Jozi owner (thabo, PENDING_VERIFICATION).
5. `GET /api/admin/organizations` → 4 real orgs with flag-free metadata; `approve/reject/suspend`
   on Jozi (id 4) and **restore `status=PENDING_VERIFICATION`** afterwards.
6. `GET /api/admin/discovery/taxonomy` countries include `flag`; admin Users country filter and
   Discovery diaspora selects render flag+name.
7. Provider tier flow on `lena` (PENDING): phone→email→identity(admin verify)→ACTIVE; **restore
   seed** (status=PENDING_VERIFICATION, level=NONE, delete the PENDING submission).
8. Register age gate: under-18 dob → 400 (when `dob` supplied); missing `dob` is allowed at
   registration and enforced at profile completion.
9. Seed counts intact: 45 users / 11 provider_profiles / 4 orgs / 14 listings / 19 slots /
   17 bookings; 0 test rows leaked (no `garbage.*`/tier-smoke users).
10. Reward economy smoke (see §3): top-up, send+accept card, mission claim, boost,
    event book + QR check-in, badges, referral summary all return 200 with correct deltas.
11. Vite `:5173` proxies `/api` and shows the landing health result.