# Phase 2 — Frontend Audit & Fixes

**Status:** Complete with live smoke tests through the Vite proxy.
**Date:** 2026-09-12

---

## Fixes Applied

| # | Fix | File |
|---|-----|------|
| F1 | Register page now collects and sends `dob` + `gender` with client-side age (must be ≥18) validation; backend age gate is mirrored in the UI. | `src/pages/Register.jsx` (done in Phase 1, verified here) |
| F2 | Legacy `/signup` page repaired for the current API: auto-derives `username` from email, sends `confirmPassword` + `dob` + `gender` + `accountType` — kept functional instead of deleted (unlinked but routed). | `src/pages/Signup.jsx` |
| F3 | Reviewed auth flow: `AuthContext` (token/localStorage, `/me` bootstrap, logout), `ProtectedRoute` (accountType → provider/org portals, role → admin, incomplete profile → `/setup`), API client error normalization (surfaces backend `message`/`fieldErrors`). No changes needed — flows are consistent with the Phase 1 backend. | `src/context/AuthContext.jsx`, `src/components/ProtectedRoute.jsx`, `src/api/client.js` |

## Live Verification (via real browser-adjacent HTTP through Vite `:5173` proxy)

| Check | Result |
|-------|--------|
| App serves on `:5173` | 200 |
| Register with full contract payload (dob/gender/country/city) → token + persisted profile | 201 + fields in `/me` |
| Login individual / provider / org-owner / admin | all 200, correct `accountType`/`role` |
| `/me` with token via proxy | 200 |
| `/auth/check-email` & `/auth/check-username` (debounce endpoints) | correct `available:false` |
| `npm run build` | SUCCESS |
| Suspended user: backend now 401s their token → AuthContext bootstrap fails → auto-logout + redirect (graceful) | by design |

## Notes

- Provider self-registration / org self-registration pages do not exist yet (accounts are created via seeder/admin). Tracked as a Phase 3 feature gap if the contract requires it (it does not list public provider/org signup endpoints).
- `coco-ssd` vendor chunk remains code-split-able; not blocking.