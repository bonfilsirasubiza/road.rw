# ROAD.rw — Shared Foundation API Contract

> Reference for the 4 team tracks. This document describes **only** the
> endpoints built in Step 0 (shared foundation). Portal-specific endpoints
> (Individual / Provider-Org / Admin) will be added on top of this base in
> their own tracks and documented separately.

- Base URL (backend): `http://localhost:8080`
- Frontend dev server proxies `/api/**` to the backend, so via the frontend
  use `http://localhost:5173/api/**`
- Auth: stateless JWT. Send `Authorization: Bearer <token>` on protected routes.
- All DTOs, never raw entities. `passwordHash` is **never** exposed.
- CORS restricted to `http://localhost:5173`.

---

## Health

### `GET /api/health`
Public (no auth).

**Response `200`**
```json
{ "status": "ok" }
```

---

## Authentication

### `POST /api/auth/register`
Public (no auth). Creates a user. Age ≥ 18 is enforced whenever `dob` is supplied at
registration, and is **always** enforced at profile completion (`POST /api/me/profile/complete`).

**Request body**
```json
{
  "username": "janedoe",
  "email": "user@example.com",
  "password": "Password123!",
  "confirmPassword": "Password123!",
  "accountType": "INDIVIDUAL",
  "displayName": "Jane Doe",
  "dob": "1995-05-20",
  "gender": "FEMALE",
  "country": "Rwanda",
  "city": "Kigali",
  "address": "KG 11 Ave",
  "languages": ["English", "Kinyarwanda"],
  "maritalStatus": "SINGLE",
  "profession": "Engineer",
  "bio": "Hello world"
}
```
- `username` (required, 3–30 chars): `^[a-zA-Z0-9_.]{3,30}$`
- `email` (required, must be valid)
- `password` (required, 8–100 chars)
- `confirmPassword` (required, must equal `password`)
- `accountType` (required): `INDIVIDUAL | PROVIDER | ORGANISATION_AGENCY` (defaults to `INDIVIDUAL`)
- `displayName` (optional, ≤120): falls back to `username` when omitted
- `dob` (optional at registration; when supplied, must be `@Past` and imply age ≥ 18): the
  quick-register flow (`/register`) omits it and collects it during the `/setup` wizard, where
  the age gate is enforced on `POST /api/me/profile/complete`
- `gender` (optional): `MALE | FEMALE | NON_BINARY | UNDISCLOSED`
- `country` (optional): resolved by name (`CountryRepository`); unknown name is ignored
- `city`, `address` (optional; address ≤255)
- `languages` (optional, list of names, ≤10): resolved to known `Language` rows
- `maritalStatus` (optional): `SINGLE | MARRIED | DIVORCED | WIDOWED | SEPARATED | UNDISCLOSED`
- `profession` (optional, ≤150), `bio` (optional, ≤2000)

**Response `201`**
```json
{
  "token": "<jwt>",
  "user": {
    "id": 9,
    "email": "user@example.com",
    "displayName": "Jane Doe",
    "dob": "1995-05-20",
    "gender": "FEMALE",
    "country": "Rwanda",
    "city": "Kigali",
    "languages": ["English", "Kinyarwanda"],
    "maritalStatus": "SINGLE",
    "profession": "Engineer",
    "bio": "Hello world",
    "verified": false,
    "createdAt": "2026-09-01T05:52:05"
  }
}
```
> Note: no `passwordHash` field. Never serialize entities directly.

**Errors**
- `400` under 18 (only when `dob` is supplied): `"You must be at least 18 years old to register"`
- `400` password mismatch: `"Passwords do not match"`
- `400` validation failure (field errors object)
- `409` duplicate email: `"An account with this email already exists"`
- `409` duplicate username: `"This username is already taken"`

---

### `POST /api/auth/login`
Public (no auth). Verifies credentials, returns JWT + user info.

**Request body**
```json
{ "identifier": "user@example.com", "password": "Password123!" }
```
- `identifier` (required): the account **email or username**

**Response `200`** — same shape as register (token + user).

**Errors**
- `401` invalid credentials: `"Invalid email or password"`
- `403` suspended account: `"Your account has been suspended"`
- `403` banned account: `"Your account has been banned"`

---

## Current user (protected)

### `GET /api/me`
Protected (JWT required). Returns the authenticated user's info.

**Response `200`** — `UserResponse` shape (same as above, no password).

**Errors**
- `401` missing/invalid token:
  ```json
  { "status": 401, "error": "Unauthorized", "message": "Authentication is required" }
  ```

---

## Entities (persisted via JPA, `ddl-auto=update`)

| Entity | Table | Key fields |
|--------|-------|-----------|
| `User` | `users` | email (unique), passwordHash, displayName, dob, gender, country, city, languages, maritalStatus, profession, bio, verified, createdAt |
| `Preference` | `preferences` (+ `preference_intentions`, `interests`, `lifestyle`) | userId (unique), intentions[], geoScope, interests[], lifestyle[] |
| `IntroductionRequest` | `introduction_requests` | senderId, recipientId, message, status, createdAt |
| `Connection` | `connections` | connectionCode `RD-{year}-{4 hex}` (generated server-side), userAId, userBId, createdAt |

**Enums**
- `Intention`: `MARRIAGE, SERIOUS_RELATIONSHIP, DATING, FRIENDSHIP, COMPANIONSHIP, LONG_DISTANCE, DIASPORA_CONNECTION, CULTURAL_EXCHANGE, SHARED_EXPERIENCES`
- `GeoScope`: `LOCAL, NATIONAL, REGIONAL, DIASPORA, CROSS_BORDER, INTERCONTINENTAL, GLOBAL`
- `RequestStatus`: `PENDING, ACCEPTED, DECLINED, MAYBE_LATER`

---

## Seed data

On first startup the backend seeds the full dataset in `docs/SEED-DATA.md` (idempotent).
The individual demo users (`DataSeeder`) use login password `SeedPass123!`:

| Email | Name | Country |
|-------|------|---------|
| amina.kane@example.com | Amina Kane | Senegal |
| david.okanlawon@example.com | David Okanlawon | Nigeria |
| sofia.moretti@example.com | Sofia Moretti | Italy |
| james.otieno@example.com | James Otieno | Kenya |
| mei.tanaka@example.com | Mei Tanaka | Japan |
| kwame.mensah@example.com | Kwame Mensah | Ghana |
| elena.silva@example.com | Elena Silva | Brazil |
| ravi.sharma@example.com | Ravi Sharma | India |

Provider/organization portal accounts (`ProviderOrganizationSeeder`) all share the dev password
`Password123!` — see `docs/SEED-DATA.md`. Current seed volume: ~45 users (individual / provider /
organization), 11 provider profiles, 14 listings, 19 availability slots, 17 bookings, 4 organizations.

Seeding is skipped if users already exist (idempotent).

---

## Run commands

```bash
# Backend (PostgreSQL at localhost:5432/roadnet_platform2; user postgres, password from $DB_PASSWORD)
cd backend && mvn spring-boot:run     # starts on :8080

# Frontend
cd frontend && npm install && npm run dev   # starts on :5173
```

Backend config is in `backend/src/main/resources/application.properties` (dev) and
`application-prod.properties` (production — requires `DB_URL`, `DB_PASSWORD`, `JWT_SECRET`,
`CORS_ALLOWED_ORIGINS`; see `.env.example`). No secret has a default in the `prod` profile.

---

# Provider-Org Portal (track: `feature/provider-org-portal`)

All endpoints below require a valid provider JWT (`Authorization: Bearer <token>`)
unless noted as **admin** (role-gated `@PreAuthorize`, e.g. `ADMIN`/`SUPER_ADMIN`).

## Fixed category taxonomy
Providers may only select from these enum values (free text is rejected with 400):
`WELLNESS, MASSAGE, COUPLE_EXPERIENCE, EVENTS, SOCIAL_ACTIVITIES, TRAVEL_EXPERIENCES, CULTURAL_EXPERIENCES`.
Sexual/adult-service listings are out of scope.

## Phase 1 — Onboarding, profile & verification
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/provider/onboarding` | Create profile (starts `PENDING_VERIFICATION`; 409 if exists) |
| GET | `/api/provider/profile/me` | Get own profile |
| PUT | `/api/provider/profile/me` | Update own profile |
| POST | `/api/provider/verification` | Submit verification document (`PENDING`) |
| PUT | `/api/provider/verification/phone` | Mark phone tier complete (cumulative) |
| PUT | `/api/provider/verification/email` | Mark email tier complete (cumulative) |
| PUT | `/api/provider/verification/identity` | Submit identity for admin review (body `{ "documentUrl" }` optional; tier granted only on approval) |
| GET | `/api/provider/verification/status` | Latest status **+ full tier breakdown** |
| POST (admin) | `/api/admin/providers/{id}/verify` | Admin: set provider `ACTIVE` + grant `IDENTITY_VERIFIED` (canonical) |
| POST (admin) | `/api/admin/providers/{id}/reject` | Admin: set provider `REJECTED` |

Provider status values: `PENDING_VERIFICATION, ACTIVE, SUSPENDED, REJECTED`.
Providers do **not** self-approve; verification is advanced by the role-gated
`/api/admin/providers/*` surface (`MarketplaceController`).

**Tiered verification (strategy Change 1).** `verificationLevel` on `ProviderProfile` is a
cumulative enum: `NONE → PHONE_VERIFIED → EMAIL_VERIFIED → IDENTITY_VERIFIED → COMMUNITY_TRUSTED`.
Operational `status` (the one that gates operating) is unchanged — tiers are additive.
`GET /verification/status` returns the full breakdown (`verificationLevel`, `phoneVerified`,
`emailVerified`, `identityVerified`, `communityTrusted`, `identitySubmissionStatus`,
`profileStatus`) — visible **only** to the provider and to Admin. Public marketplace views expose
a single boolean "Verified" pill (at least `IDENTITY_VERIFIED`), never the tier detail.

## Phase 2 — Listings & availability
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/provider/listings` | Create listing (starts `PENDING_APPROVAL`) |
| GET | `/api/provider/listings` | List own listings (with open/booked slot counts) |
| GET | `/api/provider/listings/{id}` | Get one listing |
| PUT | `/api/provider/listings/{id}` | Edit listing (returns to `PENDING_APPROVAL`) |
| PATCH | `/api/provider/listings/{id}/pause?paused=true` | Pause/resume listing |
| DELETE | `/api/provider/listings/{id}` | Archive listing |
| POST | `/api/provider/listings/availability` | Add one availability slot |
| PUT | `/api/provider/listings/{id}/availability` | Bulk replace future slots (keeps locked slots) |
| GET | `/api/provider/listings/{id}/availability` | List slots for a listing |
| DELETE | `/api/provider/listings/availability/{slotId}` | Delete an unlocked slot |
| POST (admin) | `/api/admin/listings/{id}/approve` | Admin: set listing `LIVE` (canonical) |
| POST (admin) | `/api/admin/listings/{id}/reject` | Admin: set listing `REJECTED` (with `reason`) |

Listing status values: `DRAFT, PENDING_APPROVAL, LIVE, PAUSED, REJECTED, ARCHIVED`. New/edited
listings require admin approval via `/api/admin/listings/*` (`MarketplaceController`); re-approving
a non-pending listing returns `400 "Listing is not in PENDING_APPROVAL status"`.
Listings never self-approve; new/edited listings require the internal admin stub
decision before going `LIVE`. A listing confirmed for a booking locks its slot
(`locked=true` + `bookingReference`) so it cannot be double-booked. All create/edit
requires an **ACTIVE** provider profile and rejects free-text categories server-side.

## Phase 3 — Provider bookings
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/provider/bookings` | List own incoming bookings (`?status=REQUESTED|CONFIRMED|COMPLETED|DECLINED|CANCELLED`) |
| GET | `/api/provider/bookings/{id}` | Booking detail (with listing title, price, slot time) |
| POST | `/api/provider/bookings/{id}/confirm` | Confirm a REQUESTED booking — **locks the availability slot** |
| POST | `/api/provider/bookings/{id}/decline` | Decline a REQUESTED booking |
| POST | `/api/provider/bookings/{id}/complete` | Mark a CONFIRMED booking COMPLETED |
| POST (temp) | `/api/provider/bookings/simulate` | Client-simulation stub: create a REQUESTED booking for local testing |

Booking status values: `REQUESTED, CONFIRMED, DECLINED, COMPLETED, CANCELLED`.
Confirming a booking sets its `AvailabilitySlot.locked=true` plus the booking
reference, and rejects confirmation if the slot is already locked or a concurrent
REQUESTED/CONFIRMED booking occupies it (double-book prevention). Invalid status
transitions (e.g. decline a CONFIRMED booking) return 409.

## Phase 4 — Safety (provider reports & blocks)
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/provider/safety/me` | Summary: total/open reports, blocked users, report list |
| POST | `/api/provider/safety/reports` | Report another user (`type: REPORT`) or block (`type: BLOCK`) |

`SafetyReport` fields: `type` (`REPORT|BLOCK`), `category`, `description`, `status`
(`OPEN|UNDER_REVIEW|RESOLVED|DISMISSED`). A provider cannot report themself (400).
Deeper moderation/enforcement lives in the Admin track.

## Phase 5 — Reviews (received by provider)
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/provider/reviews/summary` | Rating summary + received reviews (+ distribution per star) |
| POST | `/api/provider/reviews/{id}/respond` | Post a response (status → `RESPONDED`) |
| POST | `/api/provider/reviews/{id}/flag?reason=...` | Flag a review for moderation (status → `FLAGGED`) |
| POST (temp) | `/api/provider/reviews/simulate?bookingId=&rating=&comment=` | Seed a received review from a COMPLETED booking |

Review status values: `ACTIVE, RESPONDED, FLAGGED, REMOVED`. Ratings 1–5. One review
per listing per simulate call (409 if duplicate).

## Phase 6 — Earnings & mock payouts (Road Wallet)
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/provider/earnings` | Road Wallet balance summary + payout history |
| POST | `/api/provider/earnings/payout` | Request a mock payout of the available balance |

Earnings are derived from COMPLETED bookings (gross − 10% platform fee). The
available balance equals net minus funds already held (`PENDING`) or `PAID`
payouts; a fresh payout request is rejected with 409 when there is no balance.
Payout status values: `PENDING, PAID, FAILED, CANCELLED`. Real payment rail
integration is out of scope.

> **Road Wallet terminology (strategy §3):** the money entities (`Payout`,
> `PaymentMethodConfig`, earnings/balance) represent **monetary** Road Wallet value and
> must remain structurally separate from any future **Road Points** (non-cash reputation)
> system. No monetary balance lives on `ProviderProfile`/`Organization` — earnings are
> computed from bookings, and balances are realized only as payouts. Do not merge these
> concepts during future Points work.

## Enhancement — Provider dashboard & status awareness
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/provider/dashboard` | Aggregate: profile + trust + completeness, headline counts, upcoming bookings, listing moderation queue |

`ProviderDashboardResponse` bundles everything the portal home screen needs in
one call: `profile` (now enriched with `displayName`, `trustScore`, `verified`,
`completeness` and `completenessItems`), plus top-level `trustScore`,
`verified`, `completeness`, `missingSteps`, a `count` summary
(live/pending listings, requested/confirmed/completed bookings, review count +
average rating), and lists for `upcomingBookings`, `pendingListings` and
`liveListings`. A provider who has not onboarded receives a `profile: null`
payload with zeroed trust/completeness instead of an error, so the UI can guide
them to onboarding.

### Trust score (0–100)
Derived at runtime from: active verification (up to 15) + listing moderation
status (up to 15) + profile completeness (up to 15) + live listings (up to 10)
+ completed bookings (up to 15) + review quality (up to 15) + response rate
proxy (up to 5). It is an advisory signal, not a gating rule.

## Enhancement — Listings power tools
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/provider/listings/availability/recurring?listingId=` | Bulk-generate weekly recurring slots |

`RecurringSlotRequest`: `dayOfWeek` (1=Mon..7=Sun), `startHour`, `startMinute`,
`durationMinutes`, `weeksAhead` (1–26) and optional `startHours[]`. Slots are
scheduled from the next matching weekday for N weeks at the given start times;
existing identical (start+duration) slots are skipped so re-running is
idempotent (returns only newly created slots).

`ListingResponse` is extended with `imageUrl`, `viewCount` and `earnedRevenue`
(gross earned from COMPLETED bookings for that listing). `ListingRequest`
accepts an optional `imageUrl`.

## Enhancement — Bookings client info
`BookingResponse` is extended with `clientName` (resolved from the client
`User` record, falling back to email) and `providerEarned` (90% of the listing
price when the booking is COMPLETED, otherwise null).

## Provider Portal — completed
All six phases (onboarding/profile/verification → listings/availability →
bookings → safety → reviews → earnings) are implemented and verified end-to-end,
plus the enhancement layer (provider dashboard + status awareness, a trust /
verification layer, listings power tools with per-listing earnings and
recurring availability, and booking client-name + revenue resolution).
Two pieces are deliberately stubbed and marked for later reconciliation:
- **Admin approval** for providers and listings lives on the role-gated
  `/api/admin/providers/*` and `/api/admin/listings/*` surface (`MarketplaceController`),
  migrated from the original `/api/internal/*` + `X-Internal-Token` design (shared static
  header is weaker than role JWT authorization — do not resurrect).
- **Client-simulation** stubs (`/api/provider/bookings/simulate`,
  `/api/provider/reviews/simulate`) — the real client track provides these flows.

## Organization / Agency Portal — completed (Section 4C)

Organizations manage multiple `ProviderProfile`s (managed profiles) under one
umbrella. Managed profiles reuse the existing Provider entities — no parallel
listing/booking/review tables; only `organizations` and `organization_staff_roles`
are new structural pieces.

### Phase 1 — Onboarding & roster
- `POST /api/organization/onboarding` — create org (`PENDING_VERIFICATION`)
- `GET /api/organization/profile/me`, `PUT /api/organization/profile/me`
- `POST /api/organization/verification`, `GET /api/organization/verification/status`
- `PUT /api/organization/verification/phone`, `PUT /api/organization/verification/email`
- `PUT /api/organization/verification/identity` — orgs use the same cumulative tier model
  (`verificationLevel` on `Organization`, granted on doc approval)
- `GET/POST/PUT/DELETE /api/organization/managed-profiles` + `/{id}` with suspend/reactivate/delete
- `PUT /api/organization/managed-profiles/{id}/reassign?staffUserId=` — scope attribution
- Org verification: `AdminOrganizationController` approve/reject plus managed-profile
  approve/reject (`/api/admin/organizations/{id}/approve|reject`,
  `/api/admin/organizations/managed-profiles/{id}/approve|reject`).
  **Resolved (2026-09-12):** admin org moderation now operates on the same canonical
  `organizations` entity the portal uses (see `docs/AUDIT-REPORT-PHASE-3.md`); statuses are
  `PENDING_VERIFICATION` / `ACTIVE` / `SUSPENDED` / `REJECTED` (approve→`ACTIVE`,
  reject→`REJECTED`, suspend→`SUSPENDED`), `members` = managed `provider_profiles` count.

### Phase 2 — Listings & availability (reuse `Listings`/`AvailabilitySlot`)
- `GET /api/organization/listings?profileId=&category=&status=`
- `POST /api/organization/managed-profiles/{id}/listings` (create on behalf)
- `POST /api/organization/managed-profiles/{id}/listings/{listingId}/availability` (slot on behalf)
- `GET /api/organization/availability?profileId=` (consolidated calendar)

### Phase 3 — Bookings (reuse `Booking`; slot-locking scoped per profile)
- `POST /api/organization/managed-profiles/{id}/bookings`
- `GET /api/organization/bookings?profileId=&status=`
- `PUT /api/organization/bookings/{id}/confirm|decline|complete`

### Phase 4 — Safety oversight (reuse `SafetyReport`)
- `GET /api/organization/safety/overview`, `GET /api/organization/safety/reports?profileId=&status=`
- `PUT /api/organization/safety/reports/{id}/resolve|dismiss`

### Phase 5 — Staff roles + scope enforcement
- `GET /api/organization/staff`, `POST /api/organization/staff/invite`
- `PUT /api/organization/staff/{roleId}/scope|role`, `DELETE /api/organization/staff/{roleId}`
- Enforcement: owner / MANAGER / empty scope = full roster; scoped STAFF only their
  assigned profiles (else `403`). Verified live with a scoped operator.

### Phases 6–7 — Earnings, reviews & dashboard
- `GET /api/organization/earnings`, `GET /api/organization/reviews?profileId=`
- `POST /api/organization/managed-profiles/{id}/reviews/simulate` (roster-aware seeding stub)
- `GET /api/organization/dashboard` (scope-aware KPI + booking trends)

## Phase 8 — Reward economy (shipped 2026-09-13)

Portal (`/api/rewards`*, any logged-in user):
- `GET  /api/rewards` — overview (points, road status, wallet balance, badges, referral code, active boost)
- `GET  /api/rewards/history`, `GET /api/rewards/rules`, `GET /api/rewards/status`, `GET /api/rewards/badges`
- `POST /api/rewards/boosts/{PURCHASED|EARNED|GIFTED|EVENT|GENEROSITY}` — 24h boost
- `GET  /api/rewards/missions`, `POST /api/rewards/missions/{id}/claim`
- `POST /api/rewards/referral/apply` `{code}`, `GET /api/rewards/referral/summary`
- `GET  /api/rewards/wallet`, `POST /api/rewards/wallet/topup` `{amount}` (mock PSP)
- `GET  /api/rewards/cards?category=`, `GET /api/rewards/card-recipients?q=` (member search)
- `POST /api/rewards/cards/send` `{cardId,recipientId,message}`,
  `POST /api/rewards/cards/{id}/accept|withdraw`, `GET /api/rewards/cards/sent|received`
- `GET  /api/rewards/events?category=&city=`, `GET /api/rewards/events/{id}`
- `POST /api/rewards/events/{id}/book|cancel`, `POST /api/rewards/events/{id}/checkin` `{qr}`
  (QR = event secret; booking response returns `bookingQr`), `GET /api/rewards/events/mine`

Admin (`/api/admin/rewards`*, roles SUPER_ADMIN/FINANCE_ADMIN/ANALYST_READONLY):
- `GET /admin/rewards/dashboard`
- `GET /admin/rewards/points-ledger?page=&size=`, `/admin/rewards/wallet-ledger?page=&size=`
- `GET /admin/rewards/cards`, `GET /admin/rewards/events`

Earn mapping (idempotent per `(action, refType, refId)`, tuned from ROAD-NET-STRATEGY-DOC §5):
PROFILE_COMPLETE +10 · PHONE_VERIFIED +10 · IDENTITY_VERIFIED +30 · MEANINGFUL_INTERACTION +3
(daily cap) · SUCCESSFUL_MATCH +5 · CARD_SENT +10 · EVENT_ATTENDED +20 · EVENT_CHALLENGE +10 ·
EVENT_BRING_FRIEND +15 · EVENT_PURCHASE +10 (paid Road Experience booked via wallet) ·
REFERRAL_VERIFIED_FRIEND +15 · REFERRAL_PAYING_USER +50 · POSITIVE_FEEDBACK +10 ·
MISSION_COMPLETED = mission points.
Milestone (§5/§10): crossing 100 Road Points auto-grants a 24h Free (EARNED) Boost, once.

Road Status §6: Rookie 0 / Explorer 100 / Connector 250 / Social 500 / Adventurer 1000 /
Influencer 2500 / Road Star 5000.

Badges §7 (behavior-derived, recomputed on every award/card/wallet change): Gentleman
(≥2 positive reviews, level per 2), Generous (card value sent per ₣100k), Wealth
(card value received + wallet per ₣250k). Seller-only / buyer-only users stay at low
or no badges.

---

# Foundation & Trust (track: `foundation-account-trust`, 2026-09-15)

Email/phone verification and password reset, built on a numeric OTP foundation.
Every state transition is persisted (OTP record, `VerificationRecord` channel proof,
`SecurityEventLog` trail, in-app `Notification`) and each flow is rate-limited.

## OTP foundation

- 6-digit numeric codes (`OtpPurpose`: `EMAIL_VERIFICATION`, `PHONE_VERIFICATION`,
  `PASSWORD_RESET`); reset uses a 64-hex token.
- Codes are stored **hashed** (salt + SHA-256); x/attempt max (5), 15-min expiry,
  60-s resend cooldown, single use; consumed on verify. A `@Scheduled` sweep purges
  expired rows. All lookups are per `(userId, purpose, channel, Target)`.
- `PASSWORD_RESET` bumps `User.tokenVersion` on completion so all previously issued
  JWTs are invalidated (JWT `tver` claim is compared in `JwtAuthenticationFilter`).

## Email verification (anonymous-friendly; anti-enumeration)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/verify-email/send` | `{ "email" }` | Issues + delivers a code |
| POST | `/api/auth/verify-email` | `{ "email", "code" }` | Consumes code; sets `verified=true`; returns fresh `AuthResponse` |
| GET | `/api/auth/verification/status` | — | Authenticated: caller's verified channels |

`send` returns `{ sent, channel?, email?, ttlSeconds, resendAfterSeconds, devCode? }`.
Unknown/banned/suspended emails still answer `sent:true, generic:true` (no delivery).
`devCode` is present **only** when delivery is disabled AND `roadnet.trust.dev-code-visible=true`
(dev default; forced `false` in prod).

## Phone verification (authenticated)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/verify-phone/send` | `{ "phone" }` | Requires JWT; issues + delivers SMS code |
| POST | `/api/auth/verify-phone` | `{ "phone", "code" }` | Requires JWT; stores `phoneNumber`, bumps `verificationLevel`; returns `UserVerificationStatusResponse` |

Phone send fails `503` when no phone gateway is configured; in dev with
`roadnet.phone.provider=logging` the code is logged and `devCode` returned.

## Password reset

| Method | Path | Body |
|---|---|---|
| POST | `/api/auth/forgot-password` | `{ "email" }` (generic `{sent, generic?, ttlSeconds, resendAfterSeconds, devCode?}` response) |
| POST | `/api/auth/reset-password` | `{ "email", "token", "newPassword", "confirmPassword" }` → `{ status:"ok" }` |

Reset link format: `/reset-password?email=<email>&token=<64-hex>`; TTL 30 min.

## Channel-proof gating

`ProviderProfile`/`Organization` `markPhoneVerified` / `markEmailVerified`
(`PUT /api/provider/verification/phone|email`,
`PUT /api/organization/verification/phone|email`) now require an **APPROVED**
`VerificationRecord` (channel EMAIL/PHONE) for the **owner's user account** —
the proof must exist before the profile tier is recorded (403 otherwise). Completing
the OTP flow above creates that approved record automatically.

## Config (properties)

| Property | Dev default | Env override |
|---|---|---|
| `roadnet.otp.*` (ttl, max-attempts, cooldown, code-length, hash iterations) | enabled | `ROADNET_OTP_*` |
| `roadnet.phone.provider` | `logging` (code logged, no real SMS) | `PHONE_PROVIDER` |
| `roadnet.phone.http.url` | — | `PHONE_PROVIDER_URL` |
| `roadnet.phone.http.token` | — | `PHONE_PROVIDER_TOKEN` |
| `roadnet.rate-limit.*` (window, default limit, per-action map) | enabled | `ROADNET_RATE_LIMIT_*` |
| `roadnet.trust.dev-code-visible` | `true` (dev) / `false` (prod) | `DEV_CODE_VISIBLE` |

Rate-limit actions: `login` 5/300s, `register` 5/900s, `forgot` 3/600s, `reset`
5/300s, `email-send` 3/600s, `email-verify` 5/300s, `phone-send` 3/600s,
`phone-verify` 5/300s (default 10/300s). Overflow → `429`.

## Mail templates (MailService)

`sendEmailVerification` (6-digit grid), `sendPasswordReset` (reset link;
`sendResetLink==false` falls back to a text note), users email and provider/org
reminders use `resources/templates/email/*.html`. Notifications emitted through
`NotificationService` with `NotificationType.ACCOUNT_VERIFIED` / `ACCOUNT_SECURITY`.

## Data

- `otp_records` table + `users.token_version` (Flyway `V2__account_trust.sql`) —
  required in prod (`ddl-auto=validate`).
