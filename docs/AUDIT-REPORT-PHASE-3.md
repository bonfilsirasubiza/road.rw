# Phase 3 — Feature Completeness vs `docs/API-CONTRACT.md`

**Status:** Matrix compiled (explore pass) + spot live verification of moderation & simulation endpoints.
**Date:** 2026-09-12

---

## Completeness result

**66 of 74 contract endpoints are implemented.** The only documented-but-absent surface is
`/api/internal/*` (8 endpoints, all "internal admin moderation"), and — notably — every one of
those 8 already has a **better** role-gated equivalent implemented under `/api/admin/*`
(`@PreAuthorize`, no shared static secret). No round-trip portal/token endpoint is missing.

| Group | Documented | IMPLEMENTED | MISSING |
|-------|-----------|-------------|---------|
| Health / Auth / Me | 4 | 4 | 0 |
| Provider portal (P1–P6 + enhancements) | 35 | 31 | 4 |
| Organization portal (P1–P7) | 35 | 31 | 4 |
| **Total** | **74** | **66** | **8** |

### Missing (documented) → implemented equivalent

| Contract (line) | Under `/api/admin/*` |
|---|---|
| `POST /api/internal/provider/{id}/approve` (L187) / `reject` (L188) | `MarketplaceController` `POST /api/admin/providers/{id}/verify` / `reject` (L76/L81) ✔ verified live |
| `POST /api/internal/listings/{id}/approve` (L207) / `reject` (L208) | `MarketplaceController` `POST /api/admin/listings/{id}/approve|reject` (L43/L48) ✔ verified live |
| `POST /api/internal/organization/{id}/approve|reject` (L333) | `AdminOrganizationController` (L43/L48) |
| `POST /api/internal/organization/managed-profiles/{id}/approve|reject` (L334) | `AdminOrganizationController` (L68/L73) |

**Recommendation:** treat `/api/admin/*` as canonical and **remove** the `/api/internal/*` +
`X-Internal-Token` design from the contract (a shared static header is weaker than role JWT
authorization). Documented in Phase 5; no insecure stub implemented.

### Simulation stubs (intentionally marked stubbed in contract)
- `POST /api/provider/bookings/simulate` — ✔ `BookingController.simulate()`
- `POST /api/provider/reviews/simulate?bookingId=&rating=&comment=` — ✔ `ReviewController.simulate()`

---

## HIGH — Structural finding: dual organization models (diverged)

There are **two** organization schemas that represent the same domain entity and are **not connected**:

| Aspect | Org portal + seed (`ORGANISATION_AGENCY`) | Admin moderation UI |
|--------|------------------------------------------|---------------------|
| Entity | `model/organization/Organization` | `model/OrganizationAccount` |
| Table | `organizations` (4 seeded rows) | `organization_accounts` (1 orphan row) |
| Status vocab | `PENDING_VERIFICATION` / `ACTIVE` ... | `PENDING` / `APPROVED` / `REJECTED` |
| Primary key field | `ownerUserId` | `userId` |
| Consumed by | org portal controllers/services (`OrganizationService`, dashboard, listings, staff, earnings) | `AdminOrganizationController` / `AdminOrganizationService`, admin `Organizations.jsx` |
| Owner name field | `businessName` | `orgName` |

**Observed consequence (live):** `POST /api/admin/organizations/4/approve` for the seeded
PENDING org returns `404 "Organization not found: 4"` — the row the portal shows simply does not
exist in `organization_accounts`. Admin moderation and the org portal operate on different worlds.

> **RESOLVED (2026-09-12):** the dual-org divergence was reconciled in the post-audit
> "finish all features" pass. `AdminOrganizationService` now operates **only** on the canonical
> portal entity `model/organization/Organization` (`organizations` table):
> - Rows map `businessName` → UI `orgName`, `ownerUserId` → owner + member count from
>   `provider_profiles.organization_id`.
> - Statuses are the portal vocabulary verbatim: `PENDING_VERIFICATION`, `ACTIVE`,
>   `SUSPENDED`, plus a new `REJECTED` value added to `model/organization/OrganizationStatus`
>   (live-proven: approve→`ACTIVE`, suspend→`SUSPENDED`, reject→`REJECTED`, and a REJECTED
>   org is hard-blocked from `addManagedProfile` with `409 "Organization is REJECTED and cannot
>   manage profiles"`).
> - The admin `Organizations.jsx` filter/buttons were re-pointed to these portal statuses.
> - Schema note: existing DBs need the literal CHECK constraint relaxed, e.g.
>   `ALTER TABLE organizations DROP CONSTRAINT organizations_status_check;` then re-add with
>   `'REJECTED'` included (`ddl-auto=update` does not edit existing constraints).
> - Legacy `organization_accounts` rows are no longer read by any org-moderation path; new
>   admin-created org accounts still mirror a portal `organizations` row via
>   `AdminAccountCreateService`.

---

## Contract drift (impl vs doc) — resolved in Phase 5 docs

| Area | `API-CONTRACT.md` says | Implementation (canonical, frontend depends on it) |
|---|---|---|
| Register body | email/password/displayName/dob/gender/... (no username/confirmPassword) | requires `username` + `confirmPassword` (primary UI sends them); `displayName` falls back to `username`; `gender` optional; `dob` required ≥18 (now enforced) |
| Login body | `{ "email": ... }` | `{ "identifier": "email-or-username" }` |
| Seed users | "8 sample users" | 30+ seeded (DemoUserSeeder + DataSeeder + ProviderOrganizationSeeder) |
| DB | `roadnet` (user postgres/postgres) | `roadnet_platform2`, password env-sourced, `roadnet-*` naming |
| Moderator verbs | provider `approve/verify` naming | `/api/admin/providers/{id}/verify` ✔ |

---

## Other Phase 3 gaps (tracked)

- **No backend tests** — `src/test` empty; `mvn test` passes with zero tests. A smoke/integration
  suite should be added (flagged; not in crawl-and-fix scope).
- Provider/Org **self-registration** pages do not exist (accounts seeded or created by admin) —
  consistent with contract (no public signup endpoints for these account types).
- `websocket/ChatWebSocketHandler` unchecked-cast warning remains (low).

## Live spot verifications (this phase)

- `POST /api/admin/listings/10/approve` → `{"status":"approved","listingId":10}`; re-approve → `400` guard ✔ (seed state reverted)
- `POST /api/admin/providers/5/verify` → 200 ✔
- `POST /api/admin/organizations/4/approve` → **404** (dual-model divergence, above)