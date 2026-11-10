# Phase 1 — Backend Security & Correctness Fixes

**Status:** Complete with live verification against the running backend (`roadnet_platform2` DB).
**Date:** 2026-09-12

---

## Fixes Applied

### Security — CRITICAL

| # | Fix | Files | Verified |
|---|-----|-------|----------|
| C1 | Added `@PreAuthorize` to AdminDashboardController (was leaking platform KPIs to any user) | `controller/AdminDashboardController.java` | USER→**403**, ADMIN→**200** |
| C2 | Age ≥18 enforced at registration (`Period.between(dob, now).getYears() >= 18`), dob now required | `service/AuthService.java` | under-18 dob→**400** `"You must be at least 18 years old to register"`; missing dob→**400** `"Date of birth is required"` |
| C3/C4 | JWT secret + DB password now env-sourced (`${JWT_SECRET:...}`, `${DB_PASSWORD:...}`); new `application-prod.properties` fails fast (`validate`, required env vars) | `resources/application.properties`, `resources/application-prod.properties` (new) | prod profile boot requires env; dev keeps fallbacks |
| C5 | `AccessDeniedException` → **403** and `AuthenticationException` → **401** handled in `GlobalExceptionHandler` (was 500) | `exception/GlobalExceptionHandler.java` | USER on `/admin/moments/queue`,`/admin/users`,`/admin/roles` → **403**; anon → **401** |
| C6 | `NoHandlerFoundException`/`NoResourceFoundException` → **404** (was 500) | `exception/GlobalExceptionHandler.java` | `/admin/moments`, `/internal/provider/1/approve` → **404** |
| C7 | Removed plaintext admin password from seed log | `config/AdminSeeder.java` | log now logs email only |

### Security — MODERATE

| # | Fix | Files | Verified |
|---|-----|-------|----------|
| M1 | Removed open `/api/internal/**` permitAll wildcard (endpoints were nonexistent; matcher was a latent leak). Real internal provider approve/reject endpoints land with role gating during Strategy Alignment Change 1 | `config/SecurityConfig.java` | `/api/internal/...` now requires auth |
| M3 | `user.status` enforced at login + per-request: suspended/banned blocked at login (**403**) and their existing JWTs die immediately (**401**); `SecurityUser.isEnabled()` reflects status; `UserService.loadUserByEmail` now `@Transactional(readOnly=true)` | `service/AuthService.java`, `security/SecurityUser.java`, `security/JwtAuthenticationFilter.java`, `service/UserService.java` | pre-suspension token: 200 → after SUSPENDED: **401**; login: **403** `"Your account has been suspended"` |

### Correctness / Performance

| # | Fix | Files |
|---|-----|-------|
| M2 | Register now persists `dob`, `gender`, `city`, `address`, `country` (resolved to entity), `languages` (resolved), `maritalStatus`, `profession`, `bio` | `service/AuthService.java` |
| M4 | Discover N+1 reduced: block checks batched to one query (`findByBlockerIdOrBlockedId`); compatibility scored in one pass (`calculateForUsers` loading all preferences once) | `repository/UserBlockRepository.java`, `service/DiscoverService.java`, `repository/PreferenceRepository.java`, `service/CompatibilityService.java` |
| M5 | Flyway explicitly disabled (`spring.flyway.enabled=false`) with comment — Hibernate owns schema until a real migration strategy is introduced (Phase 4 item); boot no longer warns `No migrations found` and no longer aborts on non-empty schema | `resources/application.properties` |
| — | Frontend register page updated to collect + send `dob`/`gender` with client-side age validation (keeps `/register` working with the backend age gate) | `frontend/src/pages/Register.jsx` |

---

## Live Verification Summary (run on 2026-09-12)

- `/api/discover` returns ranked candidates with full compatibility breakdown via the batched path (200).
- Seed data intact: 45 users (31 INDIVIDUAL / 7 PROVIDER / 7 ORGANISATION_AGENCY), 11 provider_profiles, 14 listings, 17 bookings, 4 organizations.
- `mvn clean compile` BUILD SUCCESS; `mvn test` no tests present (flagged for Phase 3).
- Frontend `npm run build` SUCCESS.

## Notes / Tracked

- Interaction-status sub-queries per candidate in `DiscoverService.determineInteractionStatus` remain (4 small lookups/candidate) — acceptable at current scale; batched when discovery profile grows.
- `/api/internal/provider/{id}/approve|reject` contract endpoints to be implemented inside Strategy Alignment Change 1 (tiered verification), with explicit role gating.
- The legacy `/signup` page (Signup.jsx) still posts `displayName`/`dob`/`gender` WITHOUT `username`/`confirmPassword` — it will fail against the (now required) dob+username validation. It is unlinked; Phase 2 will align or remove it.