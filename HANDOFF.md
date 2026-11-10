# HANDOFF.md

Created at 10/03/2026 08:26:29
=== HANDOFF.md START ===
Project: ROAD.rw Platform 2
Date: 10/03/2026 08:44:41

## 0. Audit Summary
- Frontend: React 18 + Vite 5, Tailwind CSS, motion styles present (Reveal component)
- Backend: Spring Boot (Java), compiled successfully
- Build status: Frontend builds successfully (warnings about large chunks)
- Backend compiles: BUILD SUCCESS

## Current State
- Motion system exists: Reveal, RevealGroup in frontend/src/components/motion/
- Landing page has basic motion
- Skeleton components exist
- Modal/Drawer exist
- App structure is large and comprehensive

## Next Steps
1. Expand motion system per spec (Stagger, PageTransition, AnimatedCounter, etc.)
2. Implement intent-preserving redirects from landing CTAs
3. Fix navbar (fixed, no heart icons, transparent->blur on scroll)
4. Continue with all sections systematically

## Section 1.2: Motion system expanded
- Created: AnimatedCounter, PageTransition, ScrollProgress, Stagger/StaggerItem, AnimatedTabs, AnimatedBadge, MagneticButton, PressableButton, ConfettiBurst, useInView, useReducedMotion

## Section 2.1/2.3: Intent preserving and motion base
- authRedirect utilities exist (postAuthTarget, rememberIntended, consumeIntended)
- ProtectedRoute uses rememberIntended
- Navbar has fixed position, blur on scroll, no heart icons

## Section 2.3: Added motion and progress
- PageTransition and ScrollProgress integrated into App.jsx

## Section 2.1: Intent-preserving redirects added to Navbar
- CTA clicks now store intended destination

## Section 2.1: Landing CTAs updated with intent preservation
- Get Started button remembers intended destination

## Build status
- Frontend build: SUCCESS (with chunk size warnings)
- Backend compile: SUCCESS

## Section 1.3: Infrastructure helpers
- Existing: getPostAuthRedirect via authRedirect utilities, permission/subscription patterns in backend/frontend


## Section 3: Auth/Profile/Email verification
- VerifyEmail.jsx has 'Do this later' link (already present)
- SetupFlow completes profile and redirects to intended destination
- Login uses postAuthTarget for redirects


## Section 3: Auth/Profile/Email verification
- VerifyEmail.jsx has 'Do this later' link (already present)
- SetupFlow completes profile and redirects to intended destination
- Login uses postAuthTarget for redirects


## Section 4: Super Admin Content Management
- Admin ContentManagementPage exists; LandingContentPage also exists (database-backed models exist on backend based on API usage)


## Status Update
- Frontend build: SUCCESS
- Backend compile: SUCCESS
- Motion system expanded and integrated
- Intent preservation on CTAs added
- Continuing systematic implementation per master prompt

\n## Continuing implementation\n- Started systematic implementation of all remaining sections\n

## Priority 1: Core backend foundations (plans, limits, wallet, verification, redirects)

### Error contract
- ApiException carries `code` + flattened `details`; GlobalExceptionHandler emits `{message, code, ...details}`.
- ErrorCodes: PLAN_REQUIRED, FORBIDDEN, MESSAGE_LIMIT, EMAIL_NOT_VERIFIED, RETRY_AFTER, EMAIL_EXISTS, FILE_*.
- Frontend `api/client.js` preserves `err.code` / `err.details` and broadcasts `roadnet:api-error`, so no UI pattern-matches strings.

### Plan matrix (single source of truth)
- `PlatformFeature` + `PlanAccessService.can/require/matrix`; every gated route calls `require`, every lock icon reads `matrix` via `GET /me/access`.
- FREE < PLUS < GOLD < PLATINUM. chat_unlimited = PLUS+; voice_video / file_share / passport = GOLD+; road_manager = PLATINUM; content_management = SUPER_ADMIN only; admin_panel = any staff role.
- Plan refusals -> 403 `PLAN_REQUIRED` + `{required, feature}`. Role refusals -> 403 `FORBIDDEN` with no `required`, so the UI never offers an upgrade that would not help.

### Message limit
- `MessageAllowanceService`: one conditional PostgreSQL upsert per send does reset-if-expired + increment + limit check under one row lock.
- 11th message in a rolling 24h window -> 429 `MESSAGE_LIMIT` + `{limit, remaining, resetAt}`. The rejection is a throw inside the caller's transaction, so the refused increment is rolled back with the message.
- `GET /chat/limits`; `useMessageQuota` mirrors the window locally for the countdown and re-reads the server when it rolls over.

### Wallet
- `Transaction` gained providerRef / idempotencyKey / phone / note / updatedAt, with unique indexes (V22).
- Deposit only *starts* a collection; the signed webhook is the only thing that credits, and an already COMPLETED/FAILED row short-circuits replay.
- Withdrawal is reserve-and-commit, then pay out. Failure releases the reserve in its own transaction, so the money cannot be lost with the error.
- `SELECT ... FOR UPDATE` on the member row plus a client idempotency key make a double tap or a concurrent request safe; the cached balance is never negative.
- An idempotency key is only a replay for the member who created it; anyone else's is a 409, so a guessed key cannot leak a phone number.
- Wallet UI (`/wallet`) is honest about all three: nothing is credited until the webhook, a withdrawal shows as pending, and one key per attempt.

### Email verification
- `VerificationGate` -> 403 `EMAIL_NOT_VERIFIED`; OTP resend cooldown 60s and exhausted attempts return `RETRY_AFTER` + `retryAfter`.

### Redirects
- `authRedirect.js` is the only allow-list: single-slash, no scheme, no backslash, must match a real route, never an auth page. Anything else falls back to the dashboard.
- Landing CTAs (`useLandingAuth`), ProtectedRoute, Login, Signup and Register all route through it; the intent is kept in router state and sessionStorage so it survives verification and setup.

### Tests
- `PlanAccessServiceTest`, `MessageAllowanceServiceTest`, `WalletServiceTest` (10 cases incl. replay, reserve-release, negative balance, foreign idempotency key) - all green.
- `mvn -o test -Dtest=...` -> 75 tests, BUILD SUCCESS. Frontend `npm run build` -> SUCCESS.

### Known limits
- `MobileMoneyWalletProvider` is a configuration slot only: it performs no MTN/Airtel/card API calls and must not be marked configured until it does.

---

## P2 - file security, chat and friends (this pass)

### P2.1 File security
- `AttachmentPolicy.hardMaxBytes` is now configuration-driven instead of a compile-time constant, driven by `roadnet.attachments.hard-max-mb` (default 100). `AttachmentLimitsInitializer` pushes it into the policy at startup and `application.properties` uses the same property for `spring.servlet.multipart.max-file-size`, so the declared upload limit and the enforced one can no longer disagree.
- Remaining upload refusals now carry machine codes: `FILE_EMPTY` for an empty part, `FILE_TYPE_NOT_ALLOWED` for extension/magic-byte mismatches (including the image validator and the text/binary sniff), and `FILE_TOO_LARGE` for the hard ceiling and the post-ZIP check. The pre-existing refusals threw bare 400s, so the client had nothing to branch on.
- `ChatController` upload handler imports `ErrorCodes` and `AttachmentPolicy` directly instead of fully-qualifying them, and adds `size` to the too-large details so the client can show the actual number.
- Covered by `FileValidationServiceTest` (13) and `AttachmentStorageServiceTest` (10).

### P2.2 Chat
- New messages no longer yank the viewport to the bottom. The list only follows the tail when the member is already parked there (within 120px); otherwise a sticky "N new messages" button appears and `jumpToLatest` animates down. Scroll position is tracked in a ref, not state, so scrolling does not cause a render per event.
- `sendText` and the composer now read one `atFreeLimit` flag instead of two different derivations. Previously the button was disabled by the polled `/chat/limits` quota while the send guard used the `ent` snapshot taken when the conversation opened, so a member could be shown a live send button that the guard then refused.
- The free-message meter prefers the polled `remaining` over the `ent` snapshot for the same reason.

### P2.3 Friends
- The directory row now carries `requestId` for pending requests. `FriendService` keys the pending sets by the *other* person into `Map<Long, Long>` (they were `Set<Long>`), and `personRow` exposes the id only when a request is actually pending.
- `AddFriendsModal` makes pending rows actionable: Accept/Decline on `PENDING_RECEIVED`, Cancel on `PENDING_SENT`, each posting the existing `/friends/requests/{id}/{action}` endpoint and patching the row to the state the server committed. Previously both pending states were inert badges, so two of the five documented request actions were unreachable from the UI.
- Rows without a `requestId` stay read-only rather than rendering buttons that would fail.
- Directory pagination now appends instead of replacing: "Load more" was silently dropping every row already on screen.
- `onToast` tones were dropped from the new handlers because `Connection.jsx` passes a single-argument `showToast` that ignores extras.

### Access-control key casing (defect found and fixed)
- `PlatformFeature.wire()` ships lower-cased keys (`voice_video`) on `/me/access` and in `PLAN_REQUIRED` details, while `ChatFeature.name()` ships upper-cased (`VOICE_CALL`) on `/chat/entitlements` and in the socket's `upgradeRequired`. Both namespaces are real and both reach the upgrade modal.
- `UpgradeModal.FEATURE_COPY` was keyed by upper-cased enum names, so *every* lookup missed and silently fell back to the generic "This feature" copy. It is now keyed by wire name and resolved through `copyFor()`, which lower-cases and folds the chat-level names (`VOICE_CALL`, `IMAGE_ATTACHMENT`, ...) onto the commercial feature they are billed under.
- Also removed a dead fallback expression that re-looked-up the same key it had just missed.
- Audited every reader: `AccessContext.can` callers use lowercase (correct), `Connection`'s local `canCall` reads `/chat/entitlements` and uses uppercase (correct), `RoadManager`'s `can` is an unrelated manager-permission scope (correct).

### Tests
- `mvn -o test -Dtest="MessageAllowanceServiceTest,WalletServiceTest,PlanAccessServiceTest,AttachmentStorageServiceTest,FileValidationServiceTest,FriendServiceTest,RoadManagerServiceTest"` -> 99 tests, BUILD SUCCESS.
- `npm run build` -> SUCCESS.
- Added 3 `FriendServiceTest` cases pinning the directory contract: incoming row exposes the id, sent row exposes the id, non-pending row omits it.

### Known limits
- Friend actions were verified by unit tests and a production build only; there is no browser or integration test covering the modal round-trip.
- `MobileMoneyWalletProvider` remains a configuration slot with no live provider calls.

### Auth CTA defect (found and fixed in this pass)
- `useLandingAuth.proceedTo` routed the chosen auth screen through `sanitizeReturnTo`, which refuses auth pages on purpose because they are never a *return* target. `AuthPrompt` offers "Create my account" -> `/register` and that resolved to null and fell through to `/login`, so the register button silently became a second sign-in button.
- Added `sanitizeAuthPath` to `authRedirect.js`: identical structural and known-route checks, minus only the `NEVER_RETURN` rule. `proceedTo` now uses it, and the `?redirect=` intent is unchanged.
- `sanitizeReturnTo` is untouched and still refuses auth pages, so the return-leg guarantee (a visitor cannot be redirected back into a login loop) is intact.

