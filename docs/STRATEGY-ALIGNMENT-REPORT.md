# Strategy Alignment Report — Changes 1 & 2

**Date:** 2026-09-12  ·  Verified live against the running backend + Vite proxy.

---

## Change 1 — Tiered Verification ✅ complete & tested

Model (both `ProviderProfile` and `Organization`):
- Operational `status` enum is **unchanged** (`PENDING_VERIFICATION → ACTIVE → SUSPENDED → REJECTED`)
  and still gates operating — this change is additive.
- New cumulative `verificationLevel` enum `com.roadnet.model.provider.ProviderVerificationTier`:
  `NONE → PHONE_VERIFIED → EMAIL_VERIFIED → IDENTITY_VERIFIED → COMMUNITY_TRUSTED`
  (stored as a single column on `provider_profiles` and `organizations`; order documented).

New endpoints:
| Endpoint | Behavior |
|---|---|
| `PUT /api/provider/verification/phone` (and `.../organization/...`) | instant — raises tier to `PHONE_VERIFIED` |
| `PUT /api/provider/verification/email` | instant — raises to `EMAIL_VERIFIED` |
| `PUT /api/provider/verification/identity` | creates a `PENDING` ID/org-doc submission — **tier granted only on admin approval**; duplicate submits reuse the pending row (idempotent) |
| `GET /api/provider|organization/verification/status` | now returns the **full tier breakdown**: `verificationLevel`, `phoneVerified`, `emailVerified`, `identityVerified`, `communityTrusted`, `identitySubmissionStatus`, `profileStatus` |

Admin approval wiring: `POST /api/admin/providers/{id}/verify` already approves pending
submissions; it now also raises the provider's tier to `IDENTITY_VERIFIED`. Organizations
automatically derive `IDENTITY_VERIFIED` from an `APPROVED` verification doc.

### Live verification (real requests)
- Provider `lena.fischer@example.com` (PENDING): baseline `NONE/all-false` → `PUT phone` → `PHONE_VERIFIED` → `PUT email` → `EMAIL_VERIFIED` (cumulative preserved) → `PUT identity` → submission `PENDING`, tier unchanged → admin verify → **`ACTIVE` + `IDENTITY_VERIFIED`** + submission `APPROVED`. Admin `GET /api/admin/providers` shows `verificationLevel`.
- Org `thabo.ndlovu@example.com` (Jozi, PENDING): `NONE` → `EMAIL_VERIFIED` after phone+email; identity `PENDING`, `identityVerified=false`.
- Org `idrissa.kone@example.com` (AfroSafari, ACTIVE + approved doc): tier auto-derived `IDENTITY_VERIFIED`.
- Fresh onboarding (`authorize` + onboard) → `PENDING_VERIFICATION` + `NONE` (test account removed; dataset restored to 45 users / 11 providers).

### Frontend
- New `VerificationTierPanel` on the provider **and** org dashboards shows the full breakdown
  (Phone ✓ / Email ✓ / Identity ✓ or Under-review / Community trusted not-yet), plus the
  operational-status pill; `Mark verified` actions wired to the PUT endpoints.
- Public marketplace shows a **single boolean** `Verified` pill via `PublicVerifiedPill`
  (mock dataset uses `verified: true/false`) — never the tier detail.
- Admin providers table + detail panel show the `verificationLevel` (full breakdown visible to Admin).

---

## Change 2 — Road Wallet Terminology ✅ complete (naming/doc pass, no functional change)

- No stored `earnings`/`balance` field exists on `ProviderProfile`/`Organization` — earnings are
  computed from COMPLETED bookings; balances are realized only as payouts. **Nothing to rename.**
- Doc comments added to the monetary entities (`model/provider/Payout.java`,
  `model/Payout.java`, `PaymentMethodConfig.java`):
  *"Represents Road Wallet (monetary) value. Must remain structurally separate from any future
  Road Points (non-cash reputation) system — do not merge these concepts."*
- `docs/API-CONTRACT.md` earnings section retitled "Earnings & mock payouts (Road Wallet)" with a
  framing note; endpoint paths kept as-is (strategy permits) and documented.
- Verified no functional change: `GET /api/provider/earnings` returns
  `{ availableBalance: 108.0, totalGross: 120.0, totalFees: 12.0 }`.

---

## Out-of-scope confirmation
**Nothing from the out-of-scope list was built:** no Road Points engine/values/history, no Road
Status levels, no Road Cards, no Gentleman/Generous badges, no Road Events/QR check-in, no Boost,
no referral engine, no subscription-tier changes. `COMMUNITY_TRUSTED` exists only as a reserved
enum constant (never granted) and is surfaced as "not yet" in the UI.

## Considered-but-deferred items
- Road Points engine — out of scope for this pass (Change 2 provides the structural guardrail).
- Community-trusted tier (granting it) — requires a future reputation program; reserved only.
- Admin UI for the org verification gap (dual `organizations` vs `organization_accounts`) — tracked
  separately in `docs/AUDIT-REPORT-PHASE-3.md`.

## Existing flows still pass (re-verified unchanged)
- Provider dashboard (amara: 2 live listings, `verified:true`), confirmed bookings (2), earnings,
  reviews summary (1 review, 5.0), org staff (2 roles), org status/verification, register age-gate
  (under-18 `dob` → 400 when supplied; enforced at profile completion).
- `mvn compile` clean; `npm run build` SUCCESS; Vite proxy (`:5173`) serves the new tier UI + API.