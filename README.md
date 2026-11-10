# ROAD.rw — Human-Connection Platform

A full-stack **social / dating connection platform** ("RoadNet Connect") where people create
profiles, get AI-verified photos, discover compatible people, and connect through structured
introductions — with provider, organization, and admin portals built on top.

Monorepo: **Spring Boot backend** + **React (Vite) frontend**.

```
roadnet/
├── backend/                          Spring Boot 3.4 (Java 17), Maven — REST API on :8080
├── frontend/                         React 18 + Vite 5 + Tailwind CSS — dev server on :5173
└── docs/                             API contract, seed data and design system
```

---

## Table of contents

1. [High-level overview](#1-high-level-overview)
2. [Features, step by step](#2-features-step-by-step)
3. [Tech stack](#3-tech-stack)
4. [Architecture](#4-architecture)
5. [Getting started](#5-getting-started)
6. [Configuration](#6-configuration)
7. [Demo & seed data](#7-demo--seed-data)
8. [Frontend guide](#8-frontend-guide)
9. [Backend guide](#9-backend-guide)
10. [Key API endpoints](#10-key-api-endpoints)
11. [The compatibility algorithm](#11-the-compatibility-algorithm)
12. [How Discover works](#12-how-discover-works)
13. [Build & verification](#13-build--verification)
14. [Troubleshooting](#14-troubleshooting)
15. [Contributing / branching](#15-contributing--branching)

---

## 1. High-level overview

RoadNet connects people in three steps that mirror the user journey:

1. **Join** — register as an individual, a service provider, or an agency/organization.
2. **Complete your profile** — a guided, screen-by-screen setup wizard (photos first, AI-scanned,
   then personal info, interests, preferences, languages).
3. **Connect** — Discover shows compatible people (with at least 3 candidates for every login),
   you send structured **Introductions**, and successful ones become **Connections**.

Beyond individuals there are three dedicated workspaces:

| Portal | Who uses it | What it does |
|---|---|---|
| **Provider** | Service providers | Onboarding, listings, bookings, reviews, earnings, safety |
| **Organization** | Agencies / organizations | Managed profiles, listings, availability, bookings, staff, reviews, earnings, safety |
| **Admin** | Platform operators | Dashboard, users, media/verification moderation, matching weights, discovery config, moments, marketplace, bookings, payments, reviews, reports, safety, compliance, organizations, privacy, subscriptions, notifications, content, analytics, admin users, system settings |

---

## 2. Features, step by step

### 2.1 Public / onboarding
- **Landing page** with routing for `/about`, `/how-it-works`, `/features`, `/safety-center`,
  `/experiences`, `/community` (all served by `Landing.jsx`).
- **Register** (`/register`) — **one single form**, not multi-step: username + email on one row,
  password + confirm on one row, live availability checks (`/auth/check-username`,
  `/auth/check-email`), password-strength meter, per-country phone validation.
- **Login** (`/login`) — "Remember me" (stores the identifier locally), "Forgot your password?"
  link, and role-based redirect:
  - admin (`role !== USER`) → `/admin/dashboard`
  - `PROVIDER` → `/provider/dashboard`
  - `ORGANISATION_AGENCY` → `/organization/dashboard`
  - everyone else → `/discover` when `profileCompleted`, otherwise `/setup`.
- **Forgot password** (`/forgot-password`) — generic reset-success page (no reset backend yet).
- **Signup** (`/signup`) — `AuthSplitLayout`-styled registration (auto-derives `username` from
  the email, collects `confirmPassword`, `dob`/`gender` with an age ≥ 18 check); sends
  `accountType` so provider/organization signups route to their portals after login.

### 2.2 Profile setup wizard (`/setup`)
A fixed full-screen split layout (media left, form right). Steps, in order:

| Step | Component | Purpose |
|---|---|---|
| 1. Photos | `PhotoUploadStep` | Two photo slots. Each photo is **AI-checked** with COCO-SSD (in-browser, `utils/personCheck.js`) — status `reading → scanning → verified / no-person / unverified`. A profile photo with no detected person is blocked. |
| 2. Personal info | `PersonalInfoStep` | Name-derived details, gender, DOB, country (flag + name) → city (native select, auto-follows country), address, phone (validated **per country** by `utils/phoneValidation.js`, e.g. Rwanda `07[8/2/3/9]xxxxxxx`). |
| 3. Interests | `InterestsStep` | Pick interests + "what brings you here". |
| 4. Preferences | `PreferencesStep` | Intentions, geographic scopes, diaspora / intercontinental modes. |
| 5. Languages | `LanguagesStep` | Choose languages. |
| 6. Review & finish | `FinalReviewStep` | Review → `complete()` uploads `photo1`/`photo2` to `/me/profile-image` and `/me/background-image`, then posts `/me/profile/complete`. Marks `profileCompleted`, redirects to `/discover`. |

House rules: routes under `/setup` are protected — a logged-in user with `profileCompleted`
is redirected **away** from `/setup`, and an incomplete user is forced **into** it
(`components/ProtectedRoute.jsx`).

### 2.3 Individual portal (the "app" area, `PortalShell` layout)
| Route | Page | Purpose |
|---|---|---|
| `/discover` | `Discover.jsx` | Compatible people grid — see §12. Each card shows photo, name, and **Introduce / Block** actions. |
| `/moments` | `Moments.jsx` | Social moments feed. |
| `/profile` | `Profile.jsx` | View/edit own profile. |
| `/introduction` | `Introduction.jsx` | Outgoing/incoming introduction requests. |
| `/connection` | `Connection.jsx` | Your connections. |
| `/marketplace` | `Marketplace.jsx` | Provider listings marketplace. |
| `/subscription` | `Subscription.jsx` | Plans; introductions require a paid plan. |
| `/notifications` | `Notifications.jsx` | Notifications. |
| `/settings` | `Settings.jsx` | Account settings. |
| `/safety` | `SafetyCenter.jsx` | Report / block management & safety resources. |

The `PortalSidebar` supports two behaviors: a **rail mode** (individual: collapsed icon rail with
auto-expand on hover) and a **toggle mode** (provider/org: expand/collapse button). The state is
remembered in `localStorage` (`roadnet_sidebar`).

### 2.4 Introduction flow → Connections
1. On a Discover card choose **Introduce** → `IntroduceModal` checks `/subscription`.
2. If not subscribed → upsell to `/subscription`.
3. If subscribed → POST `/introductions` `{ recipientId, message }`.
4. The request is `PENDING_SENT` for the sender, `PENDING_RECEIVED` for the recipient.
5. Accepting creates a **Connection**, at which point both users are removed from each other's
   Discover results (they're already connected).

### 2.5 Provider portal (`/provider/*`)
Onboarding, listings, bookings, reviews, earnings, safety — rayon/toggle sidebar layout.

### 2.6 Organization portal (`/organization/*`)
Diagnostics dashboard, profile, managed profiles, listings, calendar/availability, bookings,
reviews, earnings, staff, safety.

### 2.7 Admin portal (`/admin/*`)
Around 25 sections (see `App.jsx`): analytics dashboard, user management, media moderation,
identity verification, matches & connections, introductions abuse queue, match weights,
compatibility spot-check, discovery config, moments moderation, marketplace (providers,
listings, category policy), bookings, payments, reviews, reports, safety, compliance,
organizations, privacy governance (GDPR), subscriptions, notifications, content management,
analytics, admin user management, and system settings.

---

## 3. Tech stack

### Backend (`backend/`)
- Java 17, **Spring Boot 3.4**(`spring-boot-starter-parent`)
- Spring Web, Data JPA, Security, Validation, WebSocket
- **Specs live-change:** Java 17 target, Spring Boot 3.4, PostgreSQL, **no Flyway** (Hibernate owns
  schema; Flyway removed from the active config after Phase 0 so seeders and `ddl-auto` are the
  single source of truth)
- **JJWT 0.12** for JWT auth
- BCrypt password hashing (Spring Security)

### Frontend (`frontend/`)
- React 18 + **Vite 5**, **Tailwind CSS 3.4**, PostCSS/Autoprefixer
- `react-router-dom` 6 (routing), `axios` (API), `lucide-react` (icons)
- `@tensorflow/tfjs` + `@tensorflow-models/coco-ssd` (browser photo person-detection)

---

## 4. Architecture

```
Browser (React SPA)  ──/api──▶ Spring Boot REST API ──▶ PostgreSQL
       │                            │
       ├─ /uploads (static images)   ├─ JWT auth (SecurityFilterChain)
       └─ /ws     (WebSocket)       └─ Seeders (CommandLineRunners, ordered)
```

- The Vite dev server **proxies** `/api`, `/uploads`, and `/ws` to `http://localhost:8080`
  (see `frontend/vite.config.js`).
- The frontend routes through `AuthProvider` → `AuthContext` for the current user and route
  guards; `ThemeProvider` for light/dark themes; `ToastProvider` for notifications.
- All API requests go through `frontend/src/api/client.js`, which attaches
  `Authorization: Bearer <token>` from `localStorage.roadnet_token` and normalizes errors.

---

## 5. Getting started

**Prerequisites:** Java 17+ (JDK 21 works), Maven, Node 18+, PostgreSQL running locally.

### Step 1 — Create the database
```bash
# already running PostgreSQL on localhost:5432
createdb -U postgres roadnet_platform2
```
Backend secrets are env-sourced (`DB_URL`, `DB_PASSWORD`, `JWT_SECRET`,
`CORS_ALLOWED_ORIGINS`) — see `.env.example`. The default `application.properties` has
dev-only fallbacks; the `prod` profile **requires** them (fails fast — Phase 4).

### Step 2 — Start the backend (`:8080`)
```bash
cd backend
mvn spring-boot:run
```
On first boot Spring creates/updates tables (`ddl-auto=update`; no Flyway — schema is
Hibernate-owned), and the ordered seeders run automatically (§7).

### Step 3 — Start the frontend (`:5173`)
```bash
cd frontend
npm install
npm run dev
```

### Step 4 — Verify
- Open `http://localhost:5173` — the landing page hits `/api/health` and shows its result.
- Log in with a demo user (§7) — individuals use `SeedPass123!`, portal users `Password123!`.

---

## 6. Configuration

### Backend — `backend/src/main/resources/application.properties`
| Key | Default | Notes |
|---|---|---|
| `spring.datasource.url` | `${DB_URL:jdbc:postgresql://localhost:5432/roadnet_platform2}` | DB connection (env) |
| `spring.datasource.username/password` | `postgres` / `${DB_PASSWORD:postgres}` | credentials (env) |
| `spring.jpa.hibernate.ddl-auto` | `update` | tables auto-created/updated |
| `roadnet.jwt.secret` | `${JWT_SECRET:<dev secret>}` | **override for production** |
| `roadnet.jwt.expiration-ms` | `86400000` (24h) | token lifetime |
| `roadnet.cors.allowed-origins` | `${CORS_ALLOWED_ORIGINS:http://localhost:5173,…}` | CORS allow-list (env) |
| `roadnet.uploads.dir` | `${user.dir}/uploads` | uploaded files |
| multipart limits | 50 MB / 55 MB | upload size caps |
| `prod` profile | — | `application-prod.properties`: `ddl-auto=validate`, **no secrets defaults** — fails fast |

### Frontend — `frontend/.env` (see `.env.example`)
| Var | Meaning |
|---|---|
| `VITE_API_URL` | Optional full backend origin; unset = same-origin `/api` via Vite proxy. |

---

## 7. Demo & seed data

Seeders run in this order (annotated `CommandLineRunner`s):

| Order | Seeder | Seeds |
|---|---|---|
| 1 | `ReferenceDataSeeder` | ~40 countries (flag emoji + code + phone code), interests, languages |
| 2 | `CitySeeder` | 20 cities per covered country (only runs when `cities` table is empty) |
| – | `DataSeeder` | 8 individual demo users (`SeedPass123!`, completed profiles) |
| – | `AdminSeeder` | Admin accounts |
| – | `ProviderOrganizationSeeder` | Providers, organizations, managed profiles, listings/slots/bookings (`Password123!`) — full portal dataset |
| – | `SystemSettingsSeeder` | Platform system settings |

Individual demo users log in with `SeedPass123!`; provider/organization portal accounts use
`Password123!`. See `docs/SEED-DATA.md` and `docs/API-CONTRACT.md` for the full account list.

See `docs/SEED-DATA.md` and `docs/API-CONTRACT.md` for the full list of demo accounts.

---

## 8. Frontend guide

### Folder map (`frontend/src`)
```
api/            axios client + auth interceptor
components/     shared UI (Form, Modal, Avatar, Selects, PortalSidebar/Shell, AuthLayouts…)
  auth/         AuthField, AuthPageLayout
  setup/        the 6 wizard steps + StepActions
  landing/      landing page building blocks (SectionShell/useDark …)
context/        AuthContext, ToastContext
pages/          Landing, Login/Register/ForgotPassword/Signup, Discover, Profile, …
  admin/        admin sections (dashboard, users, moderation, …)
  provider/     provider portal pages + layout
  organization/ organization portal pages + layout
  setup/        SetupFlow (wizard shell)
theme/          ThemeProvider / ThemeContext (light + dark)
utils/          personCheck.js (COCO-SSD), phoneValidation.js, validation.js
```

### Routing — `App.jsx`
Public routes → auth routes (`/register`, `/login`, `/forgot-password`, `/signup`) → protected
wizard (`/setup`) → protected app shell (`/discover`, `/moments`, `/profile`, …) → three portal
areas (`/provider`, `/organization`, `/admin`). Unknown paths redirect to `/`.

### Frontend conventions
- Pages use `useAuth()` / `useDark()` from contexts; dark mode is class-based.
- Design tokens: `bg-accent-gradient`, `text-primary`, `font-serif` (DM Serif Display) and
  keyframe utilities (`rd-spin`, `rd-pop`, `rd-slide-*`, `rd-kenburns`) in `index.css`.
- `VITE_LOGO_URL` can override the logo in `LogoTipo.jsx`.

---

## 9. Backend guide

### Package layout (`com.roadnet`)
```
config/     SecurityConfig, WebSocketConfig, ordered seeders, SystemSettingsSeeder
controller/ REST controllers (see §10)
security/   JWT + CurrentUser (resolves the logged-in user for controllers)
service/    business logic: DiscoverService, CompatibilityService, MatchingService, …
dto/        request/response DTOs (DiscoverPage, DiscoverCandidate, CompatibilityResult…)
model/      JPA entities + enums (User, Preference, Connection, IntroductionRequest, …)
repository/ Spring Data repositories
exception/  ApiException + GlobalExceptionHandler (structured error bodies)
```

### Security
- Stateless JWT filter; public endpoints (register/login/health/reference data under CORS).
- Controllers get the current user via `CurrentUser.get().getId()`.
- Passwords are BCrypt-hashed; tokens sign with HH `jjwt`.

---

## 10. Key API endpoints

All under `/api` (frontend base URL). Full/json contracts: `docs/API-CONTRACT.md`.

| Area | Endpoint | Notes |
|---|---|---|
| Auth | `POST /auth/register` | creates INDIVIDUAL account → redirect to `/setup` |
| | `POST /auth/login` | returns JWT + user |
| | `GET /auth/check-username`, `GET /auth/check-email` | availability |
| Me | `GET /me` | current user |
| | `POST /me/profile-image`, `POST /me/background-image` | `multipart` uploads |
| | `POST /me/profile/complete` | finish setup wizard |
| Discover | `GET /discover?page&size&minCompatibility` | candidates (see §12) |
| Introductions | `POST /introductions` | `{ recipientId, message }` (paid plan required) |
| Connections | controllers `ConnectionController` / `ConnectionOversightController` | connect / oversee |
| Safety | `POST /safety/block` | block a user (`{ userId }`) |
| Reference | `GET /countries`, `GET /cities/by-country?countryId=` | country/city selects |
| Subscription | `GET /subscription` | current plan (used by IntroduceModal gate) |
| Marketplace | `MarketplaceController` | listings etc. |
| Moments | `MomentController` | moments feed |
| Media | `MediaController` | media uploads |
| Admin | `Admin*Controller` (20+) | dashboards, users, moderation, payments, … |
| Health | `GET /health` | landing-page check |

---

## 11. The compatibility algorithm

`CompatibilityService.calculate(a, b)` scores 0–100 across **7 weighted categories**:

| Category | Max | Contribution |
|---|---|---|
| relationshipIntention | 25 | intentions overlap; full when both want MARRIAGE/SERIOUS/DATING/FRIENDSHIP |
| geographicPreference | 10 | same country (+4), same city (+3), overlapping geo-scope (+3) |
| interests | 15 | shared interests / larger list |
| lifestyle | 15 | shared lifestyle tags / larger list |
| languages | 10 | shared languages / larger list |
| longDistancePreference | 5 | both open to diaspora/intercontinental/cross-border/global = 5 |
| otherPreferences | 20 | marital status (+5), "what brings you here" (+5), age proximity (≤3/≤7/≤12yrs), geo-scope |

The result (`CompatibilityResult`) carries the total `percentage` **and** a per-category
`breakdown` used by the "Why we match" modal on Discover.

---

## 12. How Discover works

`DiscoverService.getDiscoverCandidates(user, page, size, minCompatibility)`

1. **Pool**: all completed + discoverable members (`profileCompleted`, `showProfileInDiscover`,
   `discoverable`) excluding yourself, blocked users (bidirectional), and anyone you're already
   connected with or have a pending introduction with. `size` is capped at 6 by the controller.
2. **Ranking**: `effective = compatibility% + fairnessBoost`.
   - `fairnessBoost` gives **+0…+20** to people who have never been shown or haven't appeared
     in 14+ days (stored on each user's `lastShownAt`). The top-6 therefore **rotates** — every
     member appears at least once instead of the same six people forever.
   - Preferred (opposite) gender is a ranking tie-break, **not** a hard filter.
3. **Guaranteed minimum**: if the strict pool yields < 3 people, the service widens the pool to
   all registered members (still excluding self/blocked/already-connected) and force-shows at
   least `min(3, available)` cards. **Every login gets at least ~3 people to look at and start
   connecting with.**
4. Shown users get `lastShownAt = now` persisted, so next login surfaces fresh faces.

Frontend (`Discover.jsx`) requests `GET /discover?page=0&size=6&minCompatibility=75` and renders
the compact **RoadNet Connect card** (photo + name + Introduce/Block actions with icons).

`docs/API-CONTRACT.md` documents the candidate JSON (`DiscoverCandidate` + `DiscoverPage`).
`MatchingService` additionally exposes an **admin spot-check** tool with a simplified scoring for
diagnostics (not the real Discover path).

---

## 13. Build & verification

```bash
# Backend
cd backend
mvn compile -DskipTests        # compile only
mvn spring-boot:run            # run

# Frontend
cd frontend
npm run build                  # production build (verify with vite build)
npm run dev                    # dev server
```

Notes:
- The frontend build logs only pre-existing "chunk > 500 kB" warnings
  (large `coco-ssd` + vendor chunks are code-split already).
- If `vite build` fails with `EPERM` deleting `dist/assets`, a dev/preview server or AV has
  `dist` locked — stop it or clear `dist` first.

---

## 14. Troubleshooting

| Symptom | Fix |
|---|---|
| Landing "Cannot reach the server" | Backend down — start `mvn spring-boot:run`; check `localhost:8080/api/health` |
| Login → stuck on `/setup` | `profileCompleted` is false for that user; complete the wizard (or set it via DB/admin) |
| City select empty for a country | Run `CitySeeder` once with countries present (it only seeds when the `cities` table is empty); otherwise the manual "type a city" fallback appears |
| EPERM on frontend build | Clear/lock of `dist` — `Remove-Item -Recurse -Force dist` then `npm run build` |
| CORS errors | Add the frontend origin to `roadnet.cors.allowed-origins` |

---

## 15. Contributing / branching

Team tracks branch from `develop`:
- `feature/individual-portal`
- `feature/provider-org-portal`
- `feature/admin-shared`

API shapes live in `docs/API-CONTRACT.md`, seed data in `docs/SEED-DATA.md`, and visual tokens
in `docs/DESIGN-SYSTEM.md` — keep them in sync when you change /api responses or themes.# road.rw
