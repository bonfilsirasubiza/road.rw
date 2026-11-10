# PROGRESS — Individual Portal, Part 1 of 2

**Branch:** `feature/fantasy-centre`
**Scope:** shared foundation, sidebar/topbar, registration bio, plan-gated stories, Road Manager, Discover surfaces.

## Done

| Area | Delivered |
|---|---|
| Migrations | PostgreSQL rewrites for V47–V56: `plans`, subscription columns, payments, `plan_permissions`, settings keys, `music_tracks`, story columns, story views/reactions, profile additions, `engagement_events`. |
| Portal foundation | `PortalSettingsService`, `WealthLevelService`, `TickService`, `PlanPermissionService`, `PortalFoundationController` (`/me/ticks`, `/me/wealth`, `/ticks/legend`, `/settings/public`, `/plans`, `/me/plan-permissions`, `/discover/summary`, `/me/profile-fields`, profile/road-manager/engagement posts). |
| Story lifetime | `Story` + `StoryService.create(...)` accept `durationDays` and `visibility`, enforce the member's plan (402 on overage/music lock), set `expiresAt`/`activeUntil` from the requested days; scheduler purges expired stories. |
| Sidebar | Parent categories no longer highlight/hover; only submenu items carry active state; legacy underline removed. Nav restructured to Home / Discover / Connection / Communities / Activities / Rewards & Wallet / Safety / Settings, duplicate Wallets removed, Road Manager shows a plan lock. |
| Stories UI | `StoryCreator` reads `/api/portal/me/plan-permissions`, offers 1/7/30-day lifetime capped by plan, locks music for free members, labels clip length separately; reducer and `storyService` send `durationDays`, `visibility`, `hasMusic`. |
| Registration | Optional bio field on step 1, included in `/auth/register` and shown on review; backend already accepted `bio`. |
| Plan purchase endpoint | `POST /api/portal/plans/purchase` with `PurchaseBody` record; `PortalFoundationController` injects `PortalPlanPurchaseService`; plan purchase creates `subscriptions` row, `payments` row, upgrades `users.subscription_tier`, issues wallet debit and `REDEMPTION` ledger entry; idempotent via idempotency_key; downgrade to higher active plan rejected. |
| SubscriptionExpiryService extended | Now sweeps both legacy `user_subscriptions` and new `subscriptions` rows; recomputes `users.subscription_tier` from all active plans; `cancelSubscription` deactivates portal rows and recomputes tier. |
| PaywallModal | Fully reusable wallet‑based paywall with three billing choices — Daily 1,000 FRW, Monthly 15,000 FRW, Platinum 90,000 FRW per year. Calls `POST /api/portal/plans/purchase` on success; success triggers `onSuccess` with `{billing, priceRwf}`; UI updates tier via `refresh?.()`. Options collapse to two when `includePlatinum={false}`. Supports `defaultChoice`, `includePlatinum` props. |
| Road Manager checkout | Gate now opens `PaywallModal` with Platinum choice (default `defaultChoice="platinum"`, `includePlatinum`) instead of linking to `/subscription`. Eligibility is refreshed after purchase. |
| Profile photo filter modal | Upload flow in `Profile.jsx` with `PhotoFilterModal` offering five presets (Original, Warm, Cool, Mono, Vivid). Canvas‑based filter preview then uploads the filtered JPEG to `/me/profile-image`. If user aborts, object URL is revoked. |
| Tests | Reducer test extended for lifetime/visibility/music. Backend `mvn -q -DskipTests compile` passes. All JSX/JS files that were checked pass an esbuild parse check. |
| Flyway history | V47–V56 already applied; dev DB confirmed clean before boot. |

## Open gaps

| Gap | Detail / next step |
|---|---|
| Full verification | `npm run build`, `npm test` and `npm run lint` still hang in this Windows PowerShell environment (Vite/Vitest stall at transform with no output). Node v24.20.0 works; syntax can be checked via `node --version` and esbuild binary at `node_modules/vite/node_modules/@esbuild/win32-x64/esbuild.exe`. |
| Admin screen additions | No admin‑facing screens for plan management or user tier oversight added in this part. These are deferred to Part 2 of the Individual Portal spec. |
| Media assets | `/audio/*.mp3` for `music_tracks` remain metadata‑only; missing audio files noted for follow‑up. |

## Next

1. Full verification: attempt `node`‑based lint/build with esbuild binary; resolve Vite/Vitest stalls if possible.
2. Defer admin screen additions to Part 2; keep `PROGRESS_PORTAL1.md` as the handoff artifact.
3. Ensure the `subscriptions` table and `PortalPlanPurchaseService` remain in sync; optionally add integration tests once the environment permits.
