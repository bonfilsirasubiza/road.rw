# Phase 5 — Documentation Sync

**Date:** 2026-09-12

`docs/API-CONTRACT.md`, `README.md`, `SEED-DATA.md`, `.env.example` reconciled with the
implementation after Phases 0–4. Drifts resolved:

## Register & login
- Request body now documents the **actual** `RegisterRequest`: `username` (3–30 chars),
  `confirmPassword`, `accountType` (`INDIVIDUAL|PROVIDER|ORGANISATION_AGENCY`), optional
  `displayName` (falls back to `username`), optional `gender`, `address`; `dob` optional at
  registration (when supplied, the explicit age-gate plus `@Past` apply) and required at
  profile completion where the 18+ gate is enforced. Errors updated:
  `"Passwords do not match"`, `"This username is already taken"`.
- Login documented as `{ identifier, password }` (email **or** username); added 403 responses
  for SUSPENDED/BANNED accounts.

## Moderation surface
- Removed the insecure `/api/internal/*` + `X-Internal-Token` design from the contract.
  Provider verify/reject and listing approve/reject are canonical as the role-gated
  `/api/admin/providers/{id}/verify|reject` and `/api/admin/listings/{id}/approve|reject`
  (`MarketplaceController`). Org verification updated to `/api/admin/organizations/*` with a
  pointer to the dual-org structural gap (Phase 3 finding) — unification tracked.

## Seed data / run config
- "8 sample users" replaced with the full current dataset (~45 users, 11 provider profiles,
  14 listings, 19 slots, 17 bookings, 4 orgs) and both seed passwords.
- Run commands + README updated to `roadnet_platform2`, env-sourced secrets, prod profile
  behavior (validate schema, fail-fast), Flyway disabled (Hibernate owns schema), and the
  corrected seeder list (`DataSeeder`, `ProviderOrganizationSeeder`).

## Verified accurate (no change needed)
- `docs/SEED-DATA.md` account tables and passwords match the live DB.