# ROAD.rw — Provider/Organization: Strategy Alignment Prompt (Scoped)

> Run this on your existing, already-working `feature/provider-org-portal`
> branch. Purpose: align two specific concepts from the team's new
> Foundational Product Strategy doc with what you've already built —
> **nothing more**. This is a refinement pass, not a rebuild.

---

## ROLE & HARD SCOPE BOUNDARY

You are making two targeted changes to already-working Provider and
Organization code. Read this boundary carefully before touching
anything:

**IN SCOPE (build these two things only):**
1. Replace the current binary-ish verification status with a
   tiered verification model
2. Rename/reframe the existing Payment/Payout entities and fields to
   align with "Road Wallet" terminology from the strategy doc

**OUT OF SCOPE — DO NOT BUILD, even if the strategy doc describes
them in detail:**
- Road Points engine, point values, or point history
- Road Status levels (Rookie/Explorer/Connector/etc.)
- Road Cards (gifting, card catalogue, card flow)
- Gentleman/Generous reputation badges
- Road Events, QR check-in, event rewards
- Boost mechanics
- Referral engine
- Subscription tier changes

If you find yourself writing any entity or endpoint related to the
out-of-scope list above, stop — that is scope creep beyond this
prompt's purpose. Flag it in your report as "deferred, not built" 
instead.

---

## CHANGE 1 — Tiered Verification

Replace the current `ProviderProfile.status` /
`VerificationSubmission` model (PENDING_VERIFICATION → ACTIVE →
SUSPENDED → REJECTED) with a tiered model that captures verification
*level* separately from active/inactive status.

### New/updated entity fields
On `ProviderProfile` (and `Organization`, same pattern):
- Keep the existing operational status enum (PENDING_VERIFICATION,
  ACTIVE, SUSPENDED, REJECTED) — this still controls whether the
  provider can operate on the platform
- Add a new field: `verificationLevel` enum with values:
  - `NONE`
  - `PHONE_VERIFIED`
  - `EMAIL_VERIFIED`
  - `IDENTITY_VERIFIED`
  - `COMMUNITY_TRUSTED`
- These are **cumulative tiers**, not mutually exclusive states — a
  provider can be PHONE_VERIFIED and EMAIL_VERIFIED simultaneously;
  store the highest tier reached, or model as a set of booleans
  (`phoneVerified`, `emailVerified`, `identityVerified`,
  `communityTrusted`) if that's simpler for your current schema —
  your call, but be consistent

### API changes
```
PUT /api/provider/verification/phone       -> mark phone verification complete
PUT /api/provider/verification/email       -> mark email verification complete
PUT /api/provider/verification/identity    -> submit for identity verification (still requires admin approval)
GET /api/provider/verification/status      -> returns full tier breakdown, not just one flag
```

Apply the same pattern to Organization's verification endpoints.

### Frontend
- Update the verification status badge/banner component to show which
  tiers are complete (e.g. small checkmarks per tier: Phone ✓, Email
  ✓, Identity — pending, Community Trusted — not yet), rather than a
  single "Verified" / "Not Verified" state
- Per the strategy doc's own principle: **only show the minimum
  necessary signal publicly.** On a provider's public-facing listing
  page (visible to Individual clients), show only a simple "Verified"
  badge if they've reached at least IDENTITY_VERIFIED — do NOT expose
  the full tier breakdown or any underlying documents publicly. The
  full breakdown is only visible to the provider themselves and to
  Admin.

### Acceptance criteria
- [ ] Existing operational status (PENDING/ACTIVE/SUSPENDED/REJECTED)
      still works unchanged — this change is additive, not a
      replacement of the operational gate
- [ ] Verification tiers can be marked independently and are queryable
- [ ] Public listing view shows only a simple boolean-style badge, not
      the full tier detail
- [ ] Provider's own dashboard shows the full tier breakdown

---

## CHANGE 2 — Road Wallet Terminology Alignment

Per the strategy doc §3: **Road Points (non-cash) and Road Wallet
(monetary) must remain technically and legally distinct.** Since you
are NOT building Points in this pass, this change is simpler than it
sounds: it's about making sure your existing money-related entities
are clearly scoped as monetary value, so nothing about their naming or
structure could later be confused with a points/reward balance.

### What to change
- Rename `Payment` → keep as `Payment` (it's already monetary, no
  change needed) but confirm/add a doc comment or field clarifying
  it represents real monetary value, not reward points
- If you have any `earnings` or `balance`-style field on
  `ProviderProfile`/`Organization`, rename it explicitly to
  `walletBalance` (or similar Wallet-prefixed name) so it's
  unambiguous
- Update any related endpoint paths for clarity if needed, e.g.
  `GET /api/provider/earnings/summary` → can stay as-is, or rename to
  `GET /api/provider/wallet/summary` — your call, but be consistent
  and update `docs/API-CONTRACT.md` to match whichever you choose
- Add a short comment/doc note in the Payment entity: "Represents Road
  Wallet (monetary) value. Must remain structurally separate from any
  future Road Points (non-cash reputation) system — do not merge these
  concepts."

### Acceptance criteria
- [ ] No functional change to how payments/payouts actually work —
      this is a naming/documentation clarity pass only
- [ ] `docs/API-CONTRACT.md` updated if any endpoint names changed
- [ ] A clear code comment exists on the Payment entity documenting
      the Wallet vs. Points distinction for future developers

---

## FINAL REPORT

1. Confirm Change 1 and Change 2 are complete and tested with real
   requests
2. Confirm nothing from the out-of-scope list was built
3. List anything from the strategy doc you considered building but
   deferred, with a one-line reason
4. Confirm existing tests/flows (booking, listings, staff roles) still
   pass unchanged after these edits
