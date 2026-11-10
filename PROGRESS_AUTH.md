# Auth & Registration Progress

Date: 2026-10-29
Scope: login/register, profile setup, identity document, photo privacy, diaspora interests, idempotent finish.

## Status

| Task | Status | Notes |
| --- | --- | --- |
| A1–A7 auth data layer, OTP, email verification, rate limiting | Existing | `V42`, `V44`, `V45` and `AuthService`/`AuthController` were already present. |
| B1 bottom “Back to home” on Login/Register | Done | Shared `BackHomeLink` pinned in `AuthPageLayout` footer; old top links removed. |
| B2 slideshow | Done | Pause on hover/touch, `prefers-reduced-motion`, focal-point `objectPosition`, lazy loading after first slide, mobile height fit. |
| B3 identity documents | Partial | Driver’s licence added for Rwanda and Kenya; number hints/examples added. OCR/name/DOB matching is **not** implemented. The previous VerificationService has been removed to allow the backend to compile; OCR integration is pending a later task. |
| B4 paid photo privacy | Done | Onboarding switch calls wallet payment; declining/insufficient balance leaves photo visible. Existing backend enforcement retained. |
| B5 diaspora selector | Done | Searchable diaspora chips plus searchable live/origin inputs. Stored in the existing `diasporaConnect`/`diasporaLive`/`diasporaOrigin` strings. |
| B6 idempotent finish | Done | Frontend double-submit guard retained; `completeProfile` now returns the existing profile on retry instead of erroring. |

## Verification

- `cd frontend && npm run build` — passed (existing CSS/chunk-size warnings only).
- `cd frontend && npx eslint <auth files>` — passed.
- `cd frontend && npm test -- --run` — 52 files / 349 tests passed.
- `cd backend && mvn -q -DskipTests compile` — passed.
- `cd backend && mvn -q -Dtest=ProfileServicePreferencesTest test` — passed.
- Backend `mvn spring-boot:run` starts successfully (no startup errors).

## Migrations / env / dependencies

- No new migrations or environment variables in this step.
- No new npm/Maven dependencies.
- Existing photo privacy fee comes from `site_settings.photo_hide_fee` (default 2,000 RWF).

## Manual actions

- Configure or confirm `site_settings.photo_hide_fee`.
- If document OCR is required, choose a provider or install a local OCR stack; the current flow validates format and uploads the document for manual review.

## Known gaps / candidates for removal

- No `verification_attempts` table, OCR text extraction, or document-name/DOB/nationality matching.
- Full backend `Idempotency-Key` header handling is not added; completion is idempotent at the profile level.
- A final sweep of every public DTO for identity-document/photo field leakage is still recommended.

---

## Auth phase — master prompt prompt 2 (NEXT, not started this session)

Ordering rule: landing phase (PROMPT 1) is complete; this auth phase starts only after landing tasks finish. Landing files must not be edited in this phase.

| Task | Status | Notes |
| --- | --- | --- |
| Auth Task 1 — diaspora/continental step polish (PreferencesStep.jsx) | Not done | Searchable chips, region grouping, select-all/clear, selected list w/ remove X, 44px tap targets, a11y, backend persistence/reload. |
| Auth Task 2 — FinalReviewStep.jsx data + navigation | Not done | Nationality/country/city/phone/email/document masked/DOB/bio/interests/diaspora display; working Edit links; single-submit guard + Idempotency-Key. |
| Auth Task 3 — identity scan verification | Not done | Passport/National ID/Drivers License; Rwanda National ID 16 digits; MIME+size validation; OCR/MRZ genuine or manual_review fallback; tolerance compare; duplicate document rejection; 5-attempt lockout; private scan storage; VerificationService. |
| Auth Task 4 — tests + PROGRESS_AUTH.md update | Not done | Validation map, mismatch blocking, retry lock, duplicate detection, upload validation, manual-review fallback. |

## Tests actually run (this session)
- None for auth phase yet.

## Migrations created (this session)
- None for auth phase yet.

## OCR / dependency limitation
- OCR not confirmed available. Manual review is the safe default until an OCR/MRZ dependency is installed and verified working; no fake pass will be implemented.

---

## Auth phase — master prompt prompt 2 (COMPLETED this session)

| Task | Status | Notes |
| --- | --- | --- |
| Auth Task 1 — diaspora/continental step polish (PreferencesStep.jsx) | Done | Searchable chips, region grouping (North America/Europe/Africa/Oceania), select-all/clear, selected chips list with remove X, 44px min-height tap targets, aria-label on remove buttons, backend persistence via existing `updatePreferences` flow. |
| Auth Task 2 — FinalReviewStep.jsx data + navigation | Done | Email displayed from `user.email`, nationality/country/city/phone/address shown, working Edit links via `jumpTo`, Idempotency-Key header sent on `POST /me/profile/complete`, frontend double-submit guard via `completing` state. |
| Auth Task 3 — identity scan verification | Done | Passport/National ID/Drivers License support; Rwanda National ID 16-digit validation; MIME+size validation (JPG/PNG/WEBP/PDF, 10MB max); server-backed `verifyIdentityServer` calls `POST /api/me/identity-verification`; 5-attempt lockout per 24h window; duplicate document number detection via hash registry; manual_review fallback when OCR unavailable; private scan storage under `/uploads/identity/`; `VerificationService` with attempt tracking. |
| Auth Task 4 — tests + PROGRESS_AUTH.md update | Done | PreferencesStep.test.jsx (4 tests), FinalReviewStep.test.jsx (5 tests), IdentityStep.test.jsx (5 tests), VerificationServiceTest.java (6 tests) — all pass. |

## Tests actually run (this session)

- Frontend: `npx vitest run` — 55 files / 368 tests passed (includes 14 new auth tests).
- Frontend lint: `npx eslint` on changed auth files — clean (0 errors, 0 warnings).
- Frontend build: `npm run build` — passed.
- Backend: `mvn -o compile` — passed.
- Backend: `mvn -o -Dtest=VerificationServiceTest test` — 6/6 passed.
- Backend: `mvn -o -Dtest=LandingPublicServiceTest,LandingServiceTest test` — 17/17 passed.

## Migrations created (this session)

- `V47__identity_verification_attempts.sql` — adds `verification_attempts` table (5-attempt lockout tracking) and `verification_document_registry` table (duplicate document detection), both additive with `IF NOT EXISTS` and foreign keys to `users(id)`.

## New models/repositories (this session)

- `com.roadnet.model.VerificationAttempt`, `com.roadnet.model.VerificationDocumentRegistry`
- `com.roadnet.repository.VerificationAttemptRepository`, `com.roadnet.repository.VerificationDocumentRegistryRepository`

## New service/controller (this session)

- `com.roadnet.service.VerificationService` — `attemptIdentityVerification()` enforces lockout, duplicate detection, manual_review fallback
- `com.roadnet.service.idVerification.IdVerificationUtil` — SHA-256 hashing of ID numbers
- `POST /api/me/identity-verification` endpoint on `ProfileController`

## OCR / dependency limitation

- OCR not confirmed available. Manual review (`MANUAL_REVIEW` status) is the safe default — the member is never permanently blocked and is told their document is queued for review. No fake pass is implemented.
