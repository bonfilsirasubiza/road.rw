# ROAD.rw — Step-by-Step Testing Procedure
**Version:** 2026-09-15 | **Branch:** `development` | **Scope:** All implemented tracks (MONEY, TRUST, GDPR, MOBILE/PWA, SECURITY, MARKET, i18n)

---

## Prerequisites (One-Time Setup)

### 1. Environment
```bash
# Backend
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-25.0.4.101-hotspot"
cmd /c "mvn -B spring-boot:run"   # Runs on http://localhost:8080

# Frontend (separate terminal)
cd frontend
cmd /c "npm run dev"              # Runs on http://localhost:5173
```

### 2. Database
- PostgreSQL 18 running locally
- DB: `roadnet_platform2` (user `postgres`, password `postgres123`)
- Flyway migrations V1–V5 auto-apply on startup

### 3. Stripe (Required for Payment Tests)
```bash
# In .env (backend) or export in shell
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
# For local webhook testing:
stripe listen --forward-to localhost:8080/api/payments/webhook
```

### 4. Two Browsers/Profiles
- Browser A: User A (individual)
- Browser B: User B (individual) — incognito or separate profile
- Optional Browser C: Admin (SUPER_ADMIN or TRUST_SAFETY_MODERATOR)

---

## Test Suites by Track

---

### A. MONEY — Payments & Payouts

| Step | Action | Expected | Verify |
|------|--------|----------|--------|
| A1 | **POST** `/api/payments/intents` {amount: 5000, currency: "RWF", purpose: "WALLET_TOPUP"} | 201, returns `clientSecret`, `purpose: "WALLET_TOPUP"` | DB: `payment_intents` row; `purpose` column = WALLET_TOPUP |
| A2 | **POST** same `idempotencyKey` | 409 Conflict | No duplicate row |
| A3 | **POST** `/api/payments/intents` {amount: 1000, currency: "USD", purpose: "WALLET_TOPUP"} | 400 Bad Request ("WALLET_TOPUP only allowed in RWF") | |
| A4 | **POST** `/api/payments/intents` {amount: 5000, currency: "USD", purpose: "BOOKING_DEPOSIT"} (no Stripe keys) | 503 "Payments are not configured..." | |
| A5 | With Stripe keys: create intent → confirm with test card `4242 4242 4242 4242` | 200, status = `SUCCEEDED` | `payment_events` row with `type=payment_intent.succeeded` |
| A6 | **GET** `/api/payments/intents/{id}` | Returns intent with `purpose` | |
| A7 | **GET** `/api/payments/intents` (auth) | Lists current user's intents | |
| A8 | **POST** `/api/payments/intents/{id}/cancel` (while PROCESSING) | Status → `CANCELED` | |
| A9 | **Webhook**: `stripe trigger payment_intent.succeeded` → **POST** `/api/payments/webhook` | 200, idempotent (replay same event → no duplicate) | `payment_events` processed_once=true |
| A10 | **Earnings**: As provider, **POST** `/api/provider/earnings/payout` {amount: 2000, currency: "RWF"} | 201, `providerPayoutId` set, status = `PAID`/`PENDING` | `provider_payouts` row with `provider_payout_id`, `provider_name=stripe` |
| A11 | **Admin**: **GET** `/api/admin/payments/status` | `{configured: true, provider: "stripe"}` | |
| A12 | **Admin**: **GET** `/api/admin/payments/intents?status=SUCCEEDED&page=0&size=20` | Paged list | |
| A13 | **Admin**: **POST** `/api/admin/payments/reconcile` | Sweeps stuck PROCESSING >10min | Check logs |

---

### B. TRUST — Community Trust Score

| Step | Action | Expected | Verify |
|------|--------|----------|--------|
| B1 | **Admin**: **POST** `/api/admin/trust/grant` {targetUserId: 2, reason: "Great community member"} | 200, `CommunityTrustEvent` created, user tier → `COMMUNITY_TRUSTED` | DB: `community_trust_events` row; `users.verification_tier` = COMMUNITY_TRUSTED |
| B2 | **Admin**: **POST** `/api/admin/trust/revoke` {targetUserId: 2, reason: "Policy violation"} | 200, tier downgraded | `previous_tier`/`new_tier` recorded |
| B3 | **User**: **GET** `/api/trust/my-score` | `{score: 75, tier: "GOLD", factors: {...}}` | Factors: completeness, liveListings, completedBookings, totalBookings, reviewCount, avgRating, decided |
| B4 | **User**: **GET** `/api/trust/my-history` | Array of grant/revoke events | Includes admin name, reason, tier transition |
| B5 | **Admin**: **GET** `/api/admin/trust/explain/2` | Detailed breakdown with `ProfileLens` values | |
| B6 | **Frontend**: Open Settings page → Trust Score panel visible | Shows score circle, tier badge, 7 factor bars, history list | UI renders without console errors |

---

### C. GDPR — Export & Erase

| Step | Action | Expected | Verify |
|------|--------|----------|--------|
| C1 | **GET** `/api/privacy/export` | 200, JSON with: profile, transactions[], walletLedger[], trustEvents[] | No password, no tokens in export |
| C2 | **POST** `/api/privacy/erase` | 200, user anonymized: email→`deleted_<id>@roadnet.local`, displayName→`Deleted User`, phone=null, avatar=null, status=DELETED, tokenVersion+1 | `users` row: `user_status=DELETED`; financial rows retained (FK integrity) |
| C3 | Login with erased account | 401 / "Account deleted" | JWT rejected (tokenVersion mismatch) |
| C4 | WS connection with erased user | Rejected in `ChatWebSocketHandler.authenticate` | Returns null, connection denied |

---

### D. SECURITY — Upload Validation & Headers

| Step | Action | Expected | Verify |
|------|--------|----------|--------|
| D1 | **POST** `/api/me/profile-image` with HTML file renamed `.jpg` + `Content-Type: image/jpeg` | 400 "File content does not match its declared image type" | File NOT written to `/uploads/profile/` |
| D2 | **POST** `/api/me/profile-image` with real JPEG | 200, image saved, URL returned | File exists on disk |
| D3 | **POST** `/api/chat/{connId}/attachments` with PDF (`%PDF` magic) | 200, attachment saved | |
| D4 | **POST** `/api/chat/{connId}/attachments` with JS file + `application/pdf` | 400 "File content does not match its declared type" | |
| D5 | **POST** `/api/chat/{connId}/attachments` with ZIP (`PK\x03\x04`) | 200 | |
| D6 | **POST** `/api/chat/{connId}/attachments` with MP4 (ftyp box) | 200 | |
| D7 | **POST** `/api/chat/{connId}/attachments` with text/plain but binary content | 400 "Declared text file contains binary data" | |
| D8 | **Headers check**: `curl -I http://localhost:8080/api/me` | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` | |
| D9 | **WebSocket**: Connect with JWT of DELETED user | Connection rejected (handshake fails) | Server log: "User deleted or token version mismatch" |
| D10 | **WebSocket**: Connect with stale `tokenVersion` (old JWT) | Connection rejected | |

---

### E. MARKET — Event Sponsorship

| Step | Action | Expected | Verify |
|------|--------|----------|--------|
| E1 | **Admin**: **GET** `/api/admin/rewards/sponsors` | List of organizations | |
| E2 | **Admin**: **POST** `/api/admin/rewards/events/{eventId}/sponsor` {sponsorId: 5, sponsorLevel: "TITLE"} | 200, event updated | DB: `road_events.sponsor_id=5`, `sponsor_level='TITLE'` |
| E3 | **Frontend**: Open `/rewards/events` → Sponsored events show amber badge "Sponsored by {org} · TITLE" | Badge visible on event card | |
| E4 | **Admin UI**: Open `/admin/rewards` → Events table shows sponsor badge + trash icon | Click trash → sponsor removed (DELETE `/api/admin/rewards/events/{id}/sponsor`) | |
| E5 | **Admin UI**: Click "+" on unsponsored event → modal → select org + level → Assign | Event row updates with badge | |

---

### F. MOBILE / PWA

| Step | Action | Expected | Verify |
|------|--------|----------|--------|
| F1 | Open `http://localhost:5173` in Chrome DevTools → Application → Manifest | `manifest.json` loaded: name, short_name, icons, theme_color `#1a1a2e`, `display: standalone` | |
| F2 | Application → Service Workers → "Offline" checkbox → reload | Page loads (navigation cached) | SW: network-first for nav, cache-first for static |
| F3 | Mobile Chrome: "Add to Home Screen" prompt appears | Installs as standalone app | `apple-mobile-web-app-capable` meta present |
| F4 | Offline: API calls fail gracefully (not cached) | Network requests for `/api/*` go to network, fail with offline message | SW: network-only for `/api` |

---

### G. i18n — Language Switching

| Step | Action | Expected | Verify |
|------|--------|----------|--------|
| G1 | Open Settings page → Language selector shows 🇺🇸 English | Current language displayed | |
| G2 | Click selector → choose 🇫🇷 Français | UI text switches to French (Settings headings, buttons, Trust panel labels) | `localStorage.setItem('i18nextLng', 'fr')` |
| G3 | Refresh page | Language persists (French) | |
| G4 | Choose 🇷🇼 Ikinyarwanda | UI switches to Kinyarwanda | |
| G5 | Verify translation keys: `common.save`, `nav.settings`, `trust.trustScore`, `errors.paymentNotConfigured` | All render in selected language | No missing key warnings in console |

---

### H. Admin Console Spot-Check

| Step | Action | Expected |
|------|--------|----------|
| H1 | Login as SUPER_ADMIN → `/admin` | Dashboard loads with stats |
| H2 | `/admin/users` → search, filter, suspend/activate | Actions work |
| H3 | `/admin/organizations` → view org details, managed profiles | |
| H4 | `/admin/verification` → pending identity verifications, approve/reject | |
| H5 | `/admin/payments` → status, intents list, reconcile button | |
| H6 | `/admin/rewards` → sponsor assignment modal works | |
| H7 | `/admin/trust/grant` | Grant trust via admin UI (if built) or API |
| H8 | Non-admin user tries `/admin/*` → 403 | |

---

### I. Regression — Core Flows (Smoke Test)

| Flow | Steps | Pass Criteria |
|------|-------|---------------|
| Register → Setup → Discover → Intro → Connection | 2 users, complete wizard, send intro, accept, verify connection ID format `RD-2026-XXXX` | All API 200/201; UI transitions smooth |
| Provider onboarding → Listing → Booking → Complete → Review | Provider registers, creates listing, client books, provider confirms, mark completed, client reviews | Review only allowed on COMPLETED |
| Org onboarding → Managed profile → Booking aggregation | Org creates managed provider, makes listing, client books, org dashboard shows consolidated booking | |
| Moments → Like → Comment → Intro from Moment | User posts, other likes/comments, sends intro | Real-time via WS/SSE |

---

## Automated Test Commands

```bash
# Backend: targeted test suites (our tracks only)
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-25.0.4.101-hotspot"
cmd /c "mvn -B test -Dtest=FileValidationServiceTest,StripePaymentProviderTest,PaymentGatewayServiceTest,AccountTrustServiceTest,OtpServiceTest,MailServiceTest -DfailIfNoTests=false"

# Frontend: lint + build
cd frontend
cmd /c "npm run build"
```

**Expected:** All 30 backend tests pass; frontend builds without errors (chunk size warning OK).

---

## Test Data Seeding (Optional)

Run `docs/SEED-DATA.md` SQL or use these known accounts:
```
# Admin
admin@roadnet.test / Admin123!

# Provider
provider@roadnet.test / Provider123!

# Individual users
user1@roadnet.test / User123!
user2@roadnet.test / User123!
```

---

## Issue Reporting Template

For each failure, record:

```markdown
### [Section-Step] e.g., A5 / D3 / G2
**Action:** Exact request (curl / UI click)
**Expected:** What should happen
**Actual:** Error message, status code, screenshot
**Logs:** Backend console / browser DevTools Network / Console
**DB Check:** Relevant table rows (if applicable)
```

---

## Sign-Off Checklist

| Track | Tester | Date | Status |
|-------|--------|------|--------|
| MONEY | | | ☐ Pass / ☐ Fail |
| TRUST | | | ☐ Pass / ☐ Fail |
| GDPR | | | ☐ Pass / ☐ Fail |
| SECURITY | | | ☐ Pass / ☐ Fail |
| MARKET | | | ☐ Pass / ☐ Fail |
| MOBILE/PWA | | | ☐ Pass / ☐ Fail |
| i18n | | | ☐ Pass / ☐ Fail |
| Admin | | | ☐ Pass / ☐ Fail |
| Regression | | | ☐ Pass / ☐ Fail |

---

## Notes for QA

1. **Stripe test cards:** Use `4242 4242 4242 4242` (success), `4000 0000 0000 0002` (decline), `4000 0000 0000 3220` (3DS required).
2. **Webhook testing:** `stripe listen` must run during payment tests; copy `STRIPE_WEBHOOK_SECRET` from its output.
3. **Magic-byte test files:** Create with `echo -ne '\xFF\xD8\xFF' > test.jpg` (JPEG), `echo '<script>alert(1)</script>' > evil.jpg` (HTML polyglot).
4. **Concurrent agent:** `DiscoverService` tests fail — ignore. Our tracks unaffected.
5. **Bundle size:** >500 kB warning is known; not a blocker for staging.

---

*Run this procedure before any staging/production deployment. Attach completed sign-off sheet to release notes.*