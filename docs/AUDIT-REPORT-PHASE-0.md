# Phase 0 — Production Audit Findings

**Status:** Read-only audit complete (research + live verification).
**Date:** 2026-09-12
**Scope:** Backend (`backend/`), frontend (`frontend/`), config, build.
**Method:** Static review of all controllers/services/config + live HTTP verification against a running instance on `roadnet_platform2` DB.

---

## Exit Conditions (all met)

- [x] Backend `mvn clean compile` — BUILD SUCCESS (414 files; one warning: unchecked ops in `websocket/ChatWebSocketHandler.java`)
- [x] Frontend `npm run build` — SUCCESS (3 chunks >500 kB: coco-ssd + vendor — amplification expected, not a defect)
- [x] 51 controllers, 56+ services reviewed; 74 repositories bootstrapped
- [x] Key findings verified live with HTTP requests (see evidence below)

---

## CRITICAL

### C1. Dashboard KPIs exposed to any authenticated user
- **Where:** `controller/AdminDashboardController.java:11,20` — class has NO `@PreAuthorize`; only `SecurityConfig.java:54` requires `authenticated()`.
- **Evidence (live):** regular user token → `GET /api/admin/dashboard/summary` → **HTTP 200** with full payload: `totalUsers:46`, `usersByCountry`, `usersByRole`, growth rates, 30-day trend.
- **Fix (Phase 1):** `@PreAuthorize("hasAnyRole(...)")` uniform with sibling admin controllers.

### C2. Under-18 users can register
- **Where:** `controller/AuthController.java` register handler and `service/RegisterService` — no age gate; `ProfileService` blocks <18 only later at profile completion.
- **Evidence (live):** `POST /api/auth/register` with `dob:"2015-01-01"` (age ~10) → **HTTP 200**, account + JWT created.
- **Fix (Phase 1):** validate `dob` at registration (`age >= 18`).

### C3. Hardcoded JWT secret
- **Where:** `application.properties:13` — `roadnet.jwt.secret=roadnet-dev-secret-key-change-me-in-production-...`
- **Risk:** forgeable tokens → full account takeover if compromised.
- **Fix (Phase 1):** move to environment variable / secret bound value with dev fallback guarded by profile.

### C4. Hardcoded database password
- **Where:** `application.properties:7` — plaintext postgres password committed to the repo.
- **Fix (Phase 1):** env-sourced with profile-specific fallbacks.

### C5. Authorization denials return HTTP 500 instead of 403
- **Where:** `exception/GlobalExceptionHandler.java:64-68` — `handleGeneric(Exception)` swallows `AccessDeniedException` raised by method security *before* Spring Security's filter can translate it to 403.
- **Evidence (live):** regular user → `GET /api/admin/moments/queue`, `/api/admin/users`, `/api/admin/roles` → all **HTTP 500** (admin → 200 on same endpoints). Anonymous → 401 (entry point works).
- **Fix (Phase 1):** dedicated handlers for `AccessDeniedException` → 403 and authentication exceptions → 401.

### C6. Unmapped routes return HTTP 500 instead of 404
- **Where:** `exception/GlobalExceptionHandler.java:64-68` — Spring 6.1 `NoResourceFoundException` falls into generic handler.
- **Evidence (live):** `GET /api/admin/moments` (only `/queue` mapped), `GET /api/internal/provider/1/approve`, `GET /api/admin/analytics/summary` → **HTTP 500** for any authenticated user (even admin).
- **Fix (Phase 1):** `NoResourceFoundException` / `NoHandlerFoundException` → 404.

### C7. Default admin credentials logged in plaintext
- **Where:** `config/AdminSeeder.java` — `admin@gmail.com` / `Admin@12345` written to log on seed.
- **Fix (Phase 1):** log email only; warn on default password; disable auto-seed in prod profile.

---

## MODERATE

### M1. `/api/internal/**` is permitAll with no real endpoints
- **Where:** `SecurityConfig.java:53`. Contract documents `/api/internal/provider/{id}/approve|reject`; code has **no** InternalController → any matching route is 404 (currently 500 via C6).
- **Fix:** implement the endpoints with proper role gating (see Phase 1 / contract alignment), or remove/rename the matcher.

### M2. Register DTO shape mismatch with API contract
- **Where:** `dto/RegisterRequest` (requires `username` + `confirmPassword`); `docs/API-CONTRACT.md` specifies `firstName`/`lastName`/`dob`/`email`/`password`.
- **Also:** `dob`, `gender`, `country`, `city`, `languages`, `maritalStatus`, `profession`, `bio` fields are accepted but **not persisted** during registration.
- **Evidence (live):** register with contract-shape `firstName` field is ignored; under-18 bypass (C2) uses this hole.

### M3. `user.status` not enforced on login
- **Where:** `service/AuthService.java` (authenticates by email only); `security/SecurityUser.isEnabled()` always `true`; `service/UserService.loadUserByEmail` not `@Transactional`.
- **Risk:** suspended/banned accounts can still log in and keep valid JWTs.
- **Fix (Phase 1):** reject non-ACTIVE status at authentication + JWT filter; add `@Transactional`.

### M4. N+1 query patterns
- **Where:** `service/DiscoverService.java` (`findAll` + ~8 queries per candidate); `service/CompatibilityService.java` (2 DB lookups per candidate).
- **Fix:** batch fetch / windowed queries. Repeated profiles confirm duplicate load.

### M5. Flyway vs `ddl-auto=update` conflict
- **Where:** `application.properties:8` (`ddl-auto=update`); Flyway autoconfig on, **zero** migration scripts in `db/migration`.
- **Observed:** boot log `No migrations found. Are your locations set up correctly?`; on a non-empty schema Flyway aborts (baseline conflict) unless a fresh DB is created.
- **Fix (Phase 1):** define the migration strategy: Flyway as sole DDL owner with real V1 migration, or baseline+disable, gated by profile.

### M6. CORS / origins
- **Where:** `application.properties:17` — only localhost origins. Fine for this stage; must be env-sourced for staging/prod deployment (Phase 4).

### M7. Predictable seed passwords
- `SeedPass123!`, `Password123!`, `Admin@12345` across seeders (DemoUserSeeder, DataSeeder, ProviderOrganizationSeeder, ReferenceDataSeeder, AdminSeeder).
- **Note:** acceptable for local seed; must be overridden by env before any real deployment.

---

## LOW / INFORMATIONAL

- **L1.** `websocket/ChatWebSocketHandler.java` — unchecked cast warning; safe but should be typed.
- **L2.** `service/MailService.java` — logging stub (documented behavior, not a bug; real email is a known future task).
- **L3.** `Booking` entity has no `setReference` (auto-generated via `@PrePersist`); seeder passes reference that is ignored — harmless dead param.
- **L4.** `ProfileService` blocks under-18 profile completion — **keep** as defense in depth after C2 fix.
- **L5.** Frontend build: 3 chunks >500 kB (coco-ssd model + vendor) — code-split opportunistically later; not blocking.

---

## Verified-OK During Phase 0

- BCrypt password encoding (`SecurityConfig.java:90-92`), jjwt 0.12.6 `verifyWith` usage.
- JWT filter + 401 entry point for anonymous requests.
- Admin-only endpoints correctly evaluated for role (denial currently misreported as 500 — C5 — but the check itself works).
- Health check, seeded logins (individual / provider / org / staff / admin), seeded DB counts (44 users, 4 orgs, 14 listings, 19 slots, 17 bookings, providers, verification submissions, safety reports).

---

## Phase 1 Priority Order

1. C1 dashboard authz hole (+ audit C5/C6 exception mapping to 401/403/404)
2. C3/C4 secrets → env-sourced (JWT + DB)
3. C2 + M2 register validation & field persistence
4. M3 login status enforcement + `@Transactional`
5. M5 Flyway/`ddl-auto` strategy
6. M1 `/api/internal` implementation or removal
7. C7 seeder secrets hygiene
8. M4 N+1 (Discover/Compatibility)