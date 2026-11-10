# ROAD.rw — Internship Deliverables & Feature Parity

This document addresses every section of the internship specification PDF and serves as the submission-ready technical companion to the source code.

---

## 1. Feature Parity vs Internship Spec

| Section | Spec requirement | Status | Implementation |
|---|---|---|---|
| §5 | Age 18+ gate | ✅ | `AuthService.register()` — under-18 dob returns 400; missing dob returns 400 |
| §6 | 6-intent registration | ✅ | `Signup.jsx` presents intents; `User.accountType` maps to PROVIDER/INDIVIDUAL/ORGANISATION |
| §7 | Intentions multi-select (Marriage…Cultural exchange) | ✅ | `Intention` enum + `Profile.intentions` (JPA `@ElementCollection`); `SetupFlow` + `Profile.jsx` |
| §8 | 7 geographic modes | ✅ | `GeoScope` enum (LOCAL..GLOBAL) + `GeoMatchMode` in `Preference` entity |
| §9 | Diaspora matching | ✅ | `DiasporaMapping` entity; `PreferencesStep.jsx` ("I live in X, my origin is Y"); admin `DiscoveryConfig.jsx` |
| §10 | Intercontinental matching | ✅ | Handled via `GeoMatchMode` + country/region filter in `MatchingService` |
| §11 | Full profile (bio, interests, lifestyle, languages, location, photos, verification) | ✅ | `Profile` entity 20+ fields; `Profile.jsx` edit form; `ProfileService.completeProfile()` |
| §12 | Compatibility percentage + dimension breakdown | ✅ | `MatchingService.score()` + `CompatibilityWeightSet` entity (configurable admin weights) + `Discover.jsx` radial ring |
| §13 | Do not claim to predict love | ✅ | All copy says "compatibility shows preference alignment"; no "AI knows who you'll love" language |
| §14 | "Why did we match?" explanation | ✅ | `MatchingService.whyMatch()` — human-readable reasons; `Discover.jsx` shows reasons under each card |
| §15 | No random swiping (intentional flow) | ✅ | `Discover.jsx`: card shows → View Profile / Save / Introduce Yourself; no swipe gestures; requires 500-char message |
| §16 | Introduction request with Accept / Maybe Later / Decline | ✅ | `RequestStatus` enum (PENDING/ACCEPTED/DECLINED/MAYBE_LATER/CANCELLED); `Introduction.jsx` + `Connection.jsx` |
| §17 | Connection Code (RD-YYYY-HEX) | ✅ | `Connection.java` — `generateCode()` produces `RD-2026-8F24` format; displayed in `Connection.jsx` |
| §18 | Moments (share content; like, comment, react) | ✅ | `MomentController` CRUD + reactions + comments; `Moments.jsx` full UI |
| §19 | Shared Moment → Connection bridge | ✅ | **Shipped today** — "Say hi" button on other users' moments; modal sends introduction referencing the moment |
| §20 | Experience Marketplace (provider listings with 7 attributes) | ✅ | `Listing` entity (description, photos, location, availability, price, duration, booking rules); `ProviderPortalLayout` |
| §21 | Booking system (service → time → payment → confirm → slot unavailable) | ✅ | `AvailabilitySlot` locking; `BookingService.confirm()` marks slot TAKEN |
| §22 | Availability calendar (working days, hours, slots, duration, price, status) | ✅ | `AvailabilitySlot` entity (date, startHour, durationMinutes, price, currency, status); `MyListings.jsx` recurrence UI |
| §23 | Payment architecture (mock gateway) | ✅ | Mock PSP in `EarningsService`; wallet top-up mock in `RewardsCoreService` + `CardWalletService` |
| §24 | Reviews (rating + text, moderated, linked to completed transactions) | ✅ | `Review` entity (rating, comment, reviewer, provider); `ReviewService.create()` (transaction-locked); `AdminReviews.jsx` |
| §25 | Safety center (report, block, unmatch, safety info, contact support) | ✅ | `SafetyController` + `SafetyCenter.jsx` (provider); admin `AdminSafety.jsx`; block in `SafetyController` |
| §26 | Privacy controls (6 specific) | ✅ | `Settings.jsx` → privacy panel: profile/search/location visibility, intro control, moment visibility, international; `User` entity privacy fields |
| §27 | Admin dashboard (users, profiles, reports, services, bookings, payments, analytics) | ✅ | `AdminLayout` with 20+ admin pages; `AdminDashboard.jsx` KPIs; admin `payments`, `bookings`, `reports`, `safety`, `analytics` |
| §28 | Subscription tiers (Free / Plus / Premium) | ✅ | `SubscriptionPlan` entity; `Subscription.jsx` (3 tiers, feature list); `User.subscriptionTier` drives gating |
| §29 | Notifications (9 types) | ✅ | `Notification` entity; `Notifications.jsx`; pushed on intro requests, accept, booking, verification, safety alerts |
| §30 | Search filters (11 types) | ✅ | `Discover.jsx` filters: country, region, age, gender, intention, language, interests, diaspora, distance, long-distance, verified |
| §35 | 3 innovation mechanisms | ✅ | See §2 below |
| §39 | Required deliverables | ✅ | This document; `docs/API-CONTRACT.md`; `docs/DESIGN-SYSTEM.md`; `docs/SYSTEM-ANALYSIS-HANDOFF.md` |

---

## 2. Three Innovation Mechanisms (§35 — Creative Requirement)

### 2A. Road Points — The Self-Rewarding Social Economy

**Problem.** Conventional dating platforms monetize attention but offer users no tangible return for positive behaviour. Engagement decays once users feel their time produces nothing of lasting value.

**Mechanism.** A non-cash Road Points ledger records every valuable action (profile completion, identity verification, sending a Road Card, attending an event, positive post-date feedback, bringing a verified friend, referring a paying user). Points unlock Road Status tiers (Rookie → Road Star) with escalating real benefits: increased discovery, boost access, event discounts, premium experiences, ambassador opportunities. Points are governed by anti-gaming rules: idempotent ledger entries, daily frequency caps, one-time rewards per action-per-ref, and a separation between points and wallet currency to prevent cash-out abuse.

**User benefit.** Users gain visible progress and privileges simply by being good participants — not by paying. A free-tier Road Star earns the same VIP event access as a Platinum subscriber, making the platform rewarding for everyone and creating a reason to stay active beyond any single date.

**Technical implementation.** `PointsTransaction` entity stores every award with `(user, action, refType, refId)` for idempotency. `PointsAction` enum defines reward values per the strategy spec (incl. `EVENT_PURCHASE +10` for wallet-paid Road Experiences). `RewardsCoreService.award()` checks for duplicate refs before writing, maintaining a running balance on `User.pointsBalance`. Crossing 100 Road Points auto-grants a one-time 24h Free (EARNED) Boost (§5/§10 milestone). `RoadStatus.forPoints()` maps total points to the current tier. `RewardsAdminController` exposes admin-level ledger views. Frontend renders a status card, history table, earn-rules grid, and per-milestone unlock hints.

---

### 2B. Road Cards — Social Objects That Bridge Digital and Physical

**Problem.** Most platforms treat gifting as a single transaction. There is no lasting social object, no shared experience, and no mechanism for the gesture to benefit both sides of a connection.

**Mechanism.** Road Cards are curated social-physical objects (Coffee Date, Wine Masterclass, Kigali Night limited edition) with real monetary value in Road Wallet. A sender chooses a person, selects a card, writes a message, and pays from the Road Wallet. The recipient receives the card, accepts it, and the value lands in their Road Wallet — redeemable toward Road Events or future Road Cards. Every qualifying card send automatically advances the sender's Generous reputation badge and, on first crossing ₣25,000 in total card value, triggers a free Generosity Boost (24-hour discovery priority). Cards have denomination, category, applies-to, validity, and collectibility (limited editions with fixed issuance quantities).

**User benefit.** Gifting becomes a real social act, not a micro-transaction. The sender earns visibility and generosity status; the recipient gains real experience credit; Road.rw gains revenue and retention. Limited-edition cards create scarcity without gambling mechanics.

**Technical implementation.** `RoadCard` entity (catalogue, with `limitedEdition` + `totalIssue`); `RoadCardInstance` tracks each issued card (sender, recipient, amount, currency, status: SENT → ACCEPTED/WITHDRAWN); `WalletLedgerEntry` records CARD_SENT debit, CARD_RECEIVED credit, REDEMPTION event-purchase. `CardWalletService.send()` debits sender wallet, creates instance, awards CARD_SENT points, checks generosity threshold. `RoadCardInstanceRepository.countByCard_Id()` enforces limited-edition sell-out. `BoostRepository` grants idempotent Generosity Boost.

---

### 2C. Diaspora Bridge + Intentional Introduction (Not Random Swiping)

**Problem.** Most dating platforms are limited to a single geographic area. People from the same culture living abroad have no structured way to find each other, and "swipe left / swipe right" reduces complex human intent to binary visual judgment.

**Mechanism.** The Diaspora Bridge lets a user declare: "I live in Canada, my origin is Rwanda, and I'm interested in connecting with Rwandans." Matching algorithms respect Local, National, Regional, Diaspora, Cross-Border, and Intercontinental scopes simultaneously — a user can be discoverable across any combination. The Introduction System replaces random swiping with an intentional flow: Discover → Understand (compatibility breakdown + "Why you may connect" reasons) → Introduce Yourself (mandatory 500-char personal message) → Mutual Acceptance (Accept / Maybe Later / Decline) → Connection (with a unique RD-YYYY-HEX code for support, reporting, and experience coordination).

**User benefit.** Diaspora users find culturally-aligned connections they would never discover on a local-only platform. The intentional introduction flow filters out low-effort contact, reduces harassment, and ensures every connection request carries genuine intent — leading to higher-quality matches without paying for premium visibility.

**Technical implementation.** `DiasporaMapping` entity stores origin-country ↔ current-country preferences per user. `Preference` entity captures `geoScope` (GeoScope enum) and `geoMatchMode` (GeoMatchMode enum). `MatchingService` scores geographic alignment as one of seven weighted dimensions. `DiscoverController` applies scope filters server-side. `IntroductionController` validates message length, creates `IntroductionRequest`, and `Connection` auto-generates a connection code. Frontend `Discover.jsx` shows reasons + percentage ring; `Introduction.jsx` shows Accept/Maybe Later/Decline; `Connection.jsx` shows the RD-code.

---

## 3. Compatibility Engine — Technical Explanation

The engine computes a weighted percentage match across seven configurable dimensions.

**Dimensions and default weights (admin-adjustable via `CompatibilityWeightSet`):**

| Dimension | Max points | What it measures |
|---|---|---|
| Relationship intention | 25 | Overlap in `Profile.intentions` (e.g., both selected "serious relationship") |
| Geographic preference | 10 | GeoScope alignment + country/region proximity + diaspora match |
| Interests | 15 | Jaccard similarity on `Profile.interests` (shared ÷ union) |
| Lifestyle | 15 | Marital-status alignment + profession-hobby overlap |
| Languages | 10 | Shared languages from `Profile.languages` |
| Long-distance preference | 5 | Whether both profiles accept long-distance |
| Other preferences | 20 | Age-range fit, gender preference, verified-status bonus, profile completeness |

**Score = Σ (actual / max) × 100**

Each dimension also produces human-readable `ReasonType` tags (e.g., `LANGUAGE`, `INTEREST`, `INTENTION`, `GEO`, `DISTANCE`). The top 3–4 reasons are rendered under every discovery card as "Why you may connect: …".

The engine does **not** claim to predict love or compatibility in any emotional sense. The disclosure displayed to users is:

> "Our compatibility score shows how closely your stated preferences and interests align."

Admins can reweight dimensions in real time via `PUT /api/admin/match-weights` (affects all future scoring; existing `MatchRecord` rows store the weights used at time of scoring for historical audit).

---

## 4. Known Limitations (MVP)

| Area | Limitation | Future fix |
|---|---|---|
| Payments | Wallet top-up is mock; no real PSP integration | Integrate MTN MoMo / Stripe / Flutterwave |
| Real-time chat | Moments notifications are polling-based | Migrate to WebSocket (socket.io already scaffolded in `useChatSocket.js`) |
| AI matching | No collaborative filtering or ML ranking | Phase 3 — preference-learning model |
| Video introductions | Not supported | Phase 2 — WebRTC video intro feature |
| Mobile app | Web-responsive only; no native app | Phase 2 — React Native or Flutter wrapper |
| Events | Limited to 6 seeded events; no user-created events | Phase 5 — user event creation + sponsorship |
| Marketplace | No partner onboarding for local businesses | Phase 6 — business portal with listing management |
| Push notifications | No mobile/browser push; in-app only | Phase 2 — Firebase Cloud Messaging |

---

## 5. Six-Month Roadmap

| Phase | Focus | Deliverables |
|---|---|---|
| Phase 0 (shipped) | Platform foundation | Accounts, profiles, database, wallet ledger, admin |
| Phase 1 (shipped) | Trust | Verification, safety, moderation, road care |
| Phase 2 (shipped) | Reward | Road Points, earning rules, Road Status tiers, badges, boosts, missions |
| Phase 3 (shipped) | Commerce | Road Cards, Road Wallet, send/accept/withdraw, limited editions |
| Phase 4 (shipped) | Real world | Road Events, QR check-in, event rewards (attend +20, bring-a-friend +15, challenge +10, purchase +10), |
| Phase 5 (shipped) | Growth engine | Quality referrals (paid-user +15/+50), earned visibility milestone (100 pts = free boost), reward-economy tuning |
| Phase 6 | Marketplace | Partner business portal, experience listings, sponsorship, local commerce bridge |
| Phase 7 | International | Multi-currency wallets, diaspora premium events, cross-border payment rails |

---

## 6. Technology Summary

| Layer | Stack |
|---|---|
| Frontend | React 18, Tailwind CSS, Vite, React Router v6, lucide-react icons |
| Backend | Spring Boot 3.4 + Java 21, Spring Security + JWT (stateless), Spring Data JPA |
| Database | PostgreSQL 15+ (`roadnet_platform2`), Hibernate `ddl-auto=update` |
| Auth | Stateless JWT (HMAC-SHA, 24h expiry), password hashing via `PasswordEncoder` (BCrypt) |
| Real-time | WebSocket (scaffolded for chat; in-app notifications currently polling) |
| Testing | Manual regression checklist; backend `mvn -q compile` + frontend `npm run build` as CI gates |

---

*Prepared for the Road.rw Software Development Internship submission — ORIGIN GROUP, September 2026.*
