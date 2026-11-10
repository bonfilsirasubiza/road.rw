# ROAD.rw — Remaining Work Handoff (for teammates)

Handoff for completing everything still **not done** in the platform. Status legend:
`[DONE]` fully working and QA-verified · `[PARTIAL]` works but incomplete/wired to a stub ·
`[OPEN]` not started.
Baseline: this session shipped + QA-verified sections 1–12 of
`docs/ROAD-NET-FULL-SYSTEM-TEST-CHECKLIST.md` (all PASS), pushed to branch `development`.
Everything below is the remaining scope.

---

## 1. Quick baseline — what a teammate already has

- Backend: Spring Boot on JDK 21 (`JAVA_HOME=/home/michel/.jdks/jdk-21.0.12.1+1`), port `:8080`,
  DB `roadnet_platform2` on `localhost:5432`, seeded demo dataset, entities/seeders auto-run on boot.
- Frontend: React/Vite, port `:5173`, `npm run build` passes.
- Shipped & verified: auth/register, profiles, discovery+compatibility, intentional
  introductions (accept / **maybe-later** / decline), connections (RD-codes), moments+reactions+
  comments, safety (report/block), notifications, 4 subscription tiers (FREE/PLUS/GOLD/PLATINUM),
  Road Points/Status/missions/boosts, Road Cards + wallet, Road Events (seeded) + QR check-in,
  marketplace experiences + vouchers, city hubs, full provider portal, full organization portal,
  admin dashboard/moderation, **client track** (bookings, reviews, live listings), image upload.
- Canonical endpoint surface: `docs/API-CONTRACT.md`; architecture: `docs/SYSTEM-ANALYSIS-HANDOFF.md`.

---

## 2. Verification — "Road Verified" levels (the core ask)

The product spec calls for these levels. Current implementation status:

| Road Verified level | Meaning (spec) | Status | Gap to close |
|---|---|---|---|
| **Phone Verified** (via WhatsApp) | Account ownership confirmed by OTP | `[PARTIAL]` | Today `PUT /api/provider/verification/phone` (and org equivalent) flips the flag **instantly with no OTP**. No WhatsApp/OTP flow exists for anyone (individuals, providers, orgs). Build: request OTP → deliver via WhatsApp/SMS/email → verify code → grant. Add an individual-user equivalent endpoint too. |
| **Email Verified** | Email ownership confirmed | `[PARTIAL]` | Currently a self-set flag; email delivery is a logging stub (see §4.3). Need real email OTP/link verification (send code, confirm, grant). |
| **Identity Verified** | Identity checked through an appropriate compliant provider/process | `[PARTIAL]` | Doc-upload + admin review exists for providers/orgs (`/identity`, admin approve/reject). No third-party KYC provider integration, no expiration/revocation lifecycle, and **no client-side identity verification journey**. |
| **Community Trusted** | Trust earned via sustained positive participation and clean behavior | `[OPEN]` | The enum value `COMMUNITY_TRUSTED` exists but is **never granted** in code. Needs a trust rule engine: score/milestones from clean reports, reviews, profile completeness, active tenure, verified badges; then a mechanism to grant and display it. |

### Other verifications in this system (same scope — verify/complete each)

- `ProviderVerificationTier`: NONE → PHONE_VERIFIED → EMAIL_VERIFIED → IDENTITY_VERIFIED.
  Phone/email today are instant self-verifies (no proof). Identity = upload + admin review. `[PARTIAL]`
- Organization verification mirror (org phone/email/identity + business docs review). `[PARTIAL]`
- Admin "verify user" (`channel` must be a `VerificationLevel`: EMAIL/PHONE/ID) — works, but is the
  **only** way an individual gets a level; no self-service OTP for individuals. `[PARTIAL]`
- Marketplace provider verification (`/api/marketplace/providers/{id}/verify`). `[DONE]`
- Profile/background image **person-check** (COCO-SSD) — **client-side JS only**, no server-side
  image screening, no storage of the check. Server-side check + object storage is `[OPEN]`.
- Road Status / badges / reputation — computed and shown, but **not linked to verification trust**. `[PARTIAL]`
- Notification/audit of every verify event exists (`AuditService`) but has **no admin UI/export**. `[OPEN]`

---

## 3. Open items from the system test checklist (marked ⏳ in the doc)

| # | Item | Why open |
|---|---|---|
| 2.1 / 2.2 | Photo upload AI moderation (server-side person/NSFW check) | Only client-side COCO-SSD; no backend check or pipeline. |
| 2.9 | Mid-wizard refresh keeps entered profile data | No draft persistence; refresh restarts the wizard. |
| 3.4 | Search / filtering on discover | `GET /api/discover` has no real API params for country/age/intention/language filters; UI no filter bar. |
| 4.6 | Upgrading/capping intro count behind subscription | Limits exist for likes; intro-count gating + upgrade prompt not enforced. |
| 6.4 | Start an introduction from a moment/profile directly | Idea (intro from moment card) not built; intro only from discover. |

---

## 4. Functional gaps still open (from handoff punch-list, updated)

1. **Zero automated tests.** `src/test` empty; all verification is hand-rolled HTTP smoke tests.
   Add JUnit + Testcontainers service tests and a seed-state regression suite.
2. **No password reset backend.** `/forgot-password` page exists but posts nowhere; no reset token,
   no expiry, no email. Real-world blocker.
3. **Email is a logging stub.** `MailService` only `log.info("[MAIL-DEV] would send…")`. Need real
   SMTP/resend-like provider, templates (welcome, accept, reset, verification, notifications), queuing.
4. **No real payments/payouts.** Wallet top-up and payouts are mock; no PSP (MoMo/Stripe/Flutterwave),
   no charge/authorize, no payout API. Keep structurally separate from Road Points.
5. **Chat has backend but no UI.** WS chat exists and is Connection-gated; no page consumes it.
   Build the chat UI (auth via socket, gated to connected pairs) + in-app notification shell.
6. **Signup consolidation.** `/signup` (`Signup.jsx`) duplicates `/register` — keep one onboarding flow.
7. **Public provider / organization self-signup** does not exist — portal accounts only via seeder or
   admin "Add account". Build public signup + verification journey (account → docs → admin review → ACTIVE).
8. **Residual N+1** in `DiscoverService.determineInteractionStatus` (~4 queries per candidate).
   Batch it at scale.
9. **Legacy schema cruft:** `organization_accounts` / `OrganizationAccount` / `OrganizationMember`
   leftover from the dual-org reconcile. Drop deliberately; remove the legacy write in
   `AdminAccountCreateService`. (Keep portal `organizations` write.)
10. **Uploads local-disk only.** No object storage/CDN, virus scan, resize pipeline; verify listed
    uploads path; keep COCO-SSD as UX-only and add server-side checks.
11. **No rate limiting** on auth/verify endpoints (brute-force surface).
12. **No audit UI/export** though `AuditService` records events.
13. **Tiny country (~40) / city seed** — needs full ISO dataset + geocoding + address fields.
14. **Notification delivery**: persistence works; email/WS real-delivery channel pending (ties to #3/#5).
15. **No CI/CD, no Docker compose, no versioned migrations.** Flyway disabled; Hibernate owns schema
    (this caused the CHECK-constraint traps — migrate to Flyway + `ddl-auto=none` in prod).
16. **No observability**: request-ID logging, `/actuator/health`, metrics, tracing beyond `/api/health`.
17. **No localization/i18n** — all strings inline (global-market blocker).
18. **No GDPR tooling** — data-export / right-to-erasure endpoints that run full account removal + audit.
19. **JWT in localStorage** — consider httpOnly cookie + CSRF, document trade-off.
20. **Monolith packages** (143 models / 55 services in one tree) — refactor into modules with ports in later pass.
21. **Pagination/index audit** on admin list endpoints beyond users.
22. **Hardcoded seed passwords** — make env-overridable; block `Password123!`-style creds in prod boot.

---

## 5. Simple features / small wins (quick "easy" bucket)

- Verify the "maybe-later" timer/nudge behavior after a connection is accepted (auto nudge for
  unaccepted intros). `[PARTIAL]`
- Events: only 6 seeded events; user-created events + sponsorship. `[OPEN]`
- Marketplace: partner (business) self-onboarding portal, not just admin-added. `[OPEN]`
- Push notifications (web push/FCM) — in-app only today. `[OPEN]`
- Multi-currency wallets + diaspora premium events + cross-border rails. `[OPEN]`
- Mobile-ready PWA/Capacitor wrapper. `[OPEN]`
- Video introductions (WebRTC) — Phase 2. `[OPEN]`
- Frontend empty-states / loading skeletons pass across new pages. `[PARTIAL]`

---

## 6. Suggested order for the teammate

**Tier 1 — foundation & trust (do first):**
1. Real email provider + password reset (2, 3)
2. Automated test suite for key services (1)
3. CI + Docker Compose + Flyway migrations (15)
4. Phone/email OTP verification incl. WhatsApp, individuals + provider + org (Road Verified P1/P2)
5. Rate limiting on auth/verify

**Tier 2 — close functional holes:**
6. Chat UI + in-app notification delivery (5, 14)
7. Public provider/org signup journey (7)
8. Discover search filters + wizard draft persistence (3.4, 2.9)
9. Server-side image moderation pipeline (2.1/2.2, 10)
10. Legacy schema cleanup (9)

**Tier 3 — money & market:**
11. Real payment PSP + payout engine (4)
12. Community Trusted + trust scoring (Road Verified P4)
13. User-created events, partner marketplace onboarding, i18n, GDPR export/erasure, PWA

---

## 7. Pointers for continuing

- Run backend: `export JAVA_HOME=/home/michel/.jdks/jdk-21.0.12.1+1 && mvn -q spring-boot:run` from `backend/`
  (first boot seeds full demo data; DB `roadnet_platform2`, admin `admin@gmail.com` / `Admin@12345`).
- Run frontend: `npm run dev` in `frontend/` (`:5173`).
- Verification endpoints: `backend/src/main/java/com/roadnet/{controller,service,model}` —
  `ProviderController`/`OrganizationController` (`/verification/phone|email|identity`),
  `AdminUserService` (`LEVEL_ORDER` = EMAIL, PHONE, ID), `model/enums/VerificationLevel.java`,
  `model/provider/ProviderVerificationTier.java`.
- Do not regress: everything in `docs/ROAD-NET-FULL-SYSTEM-TEST-CHECKLIST.md` currently PASSES —
  after any change, re-run that checklist before merging.

---

## 8. Post-merge run notes (teammate's trust/payments/Flyway changes)

- The backend now uses **Flyway** (V1__baseline.sql + V2-V6). On an existing dev DB, `baseline-on-migrate=true`
  baselines V1 and applies V2-V6 automatically; Hibernate `ddl-auto=update` still iterates for dev.
- DB password is env-driven: `spring.datasource.password=${DB_PASSWORD:postgres123}`. If your local
  postgres password differs (this machine uses `postgres`), run with `DB_PASSWORD=postgres` exported.
- Login now accepts `{"identifier": "<email-or-username>", "password": ...}` (renamed from `email`).
- Password reset is now an OTP flow (6-digit codes): `/auth/forgot-password`, `/auth/reset-password`,
  `/auth/verify-email/send`, `/auth/verify-email`, `/auth/verify-phone/send`, `/auth/verify-phone`.
  With `roadnet.trust.dev-code-visible=true` (dev default) the code/`devCode` is returned in the response
  instead of emailed, so the flows are testable end-to-end without SMTP.
- Mail/Gmail/Stripe are all opt-in via env vars (`MAIL_ENABLED`, `STRIPE_SECRET_KEY`, Gmail OAuth);
  everything is fully functional and demoable with them off.
- Frontend: `react-i18next`/`i18next` are already in `package.json` (run `npm install` once after pulling);
  `/safety` is the user SafetyCenter, provider one is `/provider/safety`; `/preferences` is wired.

---

## 9. Experiences learn-more / member bookings / guest checkout (delivered)

Shipped and E2E-verified (137-check API suite, all PASS). Adds the "Learn More / Book" experience
flow for members and an admin-approval guest checkout for walk-ins.

### Member journey (portal)
- `/experiences` (inside the member `PortalShell`) lists the live catalog with search + category
  chips. Each card has **Learn More** → detail drawer with a time-slot picker (locked/past slots
  hidden), guests stepper, price total, and **Book** straight to the existing `POST /api/bookings`
  (`BookingService`). A **My bookings** table shows reference / listing / time / guests / status with
  cancel for requested ones.
- Wiring: `frontend/src/pages/Experiences.jsx`,
  `frontend/src/components/experiences/{ExperienceCard,ExperienceDetail}.jsx`,
  `frontend/src/api/experiences.js`; portal nav entry "Experiences" + `CalendarRange` icon.

### Guest checkout (no account, public)
- Public route `/experiences/browse` (`frontend/src/pages/ExperiencesExplore.jsx`) renders the same
  catalog publicly (Navbar + light hero + "how it works" + member sign-in CTA). The navbar
  **Experiences** item and the landing Experiences section now point here.
- Guest books via `POST /api/public/guest-bookings`
  (`GuestBookingController` → `GuestBookingService`): validates contact fields, rate-limits per email
  (5/600s), immediately **locks the slot** with a booking reference, creates the booking as
  `PENDING_ADMIN_REVIEW`, notifies the provider, and returns id/reference/status/slotStart.
- A guest booking never uncovers a client account; `bookings.client_user_id` is nullable and
  `is_guest`/`guest_name`/`guest_email`/`guest_phone` columns were added (Flyway `V9__guest_bookings.sql`).

### Admin review
- New statuses `PENDING_ADMIN_REVIEW` (awaiting approval) and `REJECTED` (admin-rejected; distinct
  from provider `DECLINED`).
- `POST /api/admin/bookings/{id}/approve` → `CONFIRMED` (slot stays locked with the reference) and
  `POST /api/admin/bookings/{id}/reject` (reason required) → `REJECTED` **and releases the slot**.
  Both email the guest (dev log when mail disabled) and notify the provider.
- `GET /api/admin/bookings` rows now include `isGuest`, `guestName/Email/Phone`, `listingTitle`,
  `providerName`, `slotStart`. `BookingsOverview.jsx` gained **Pending Review** and **Rejected** tabs,
  guest badges/drawer section, approve/reject actions (reject needs a reason), and a "Pending Review"
  KPI card.
- `SecurityConfig` opens `GET /api/listings/**` and `/api/public/**` (all methods) to the public;
  admin review endpoints stay token-gated.

### Still open (Part 1 finishing, not in this pass)
- Admin `/admin/listings` approval page still renders `ComingSoon` (backend endpoints
  `GET /api/admin/listings`, `approve/reject/suspend` exist and are E2E-tested).
- Admin analytics stub panels, dead-code cleanup (legacy `AdminLogin.jsx`, provider simulate tools).