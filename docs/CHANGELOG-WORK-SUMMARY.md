# Road.Rw Platform — Complete Work Summary (added / fixed)

Scope: every file created or modified from the initial commit (`ed2b07d`)
through branch `development`. Legend: **NEW** = added, **UPD** = modified.

---

## 1. Subscription (4 tiers: FREE / PLUS / GOLD / PLATINUM)
- **NEW** `model/enums/SubscriptionTier.java`, `SubscriptionPlanTier.java`, `service/AccessFormulaService.java` (daily limits, discovery boosts, identity sharing, premium discovery per tier), `service/PlanSubscriptionService.java` (plans + wallet purchase), `controller/SubscriptionController.java` (`GET /subscription/plans`, `/subscription/access`, `POST /subscription/purchase`), `config/SubscriptionPlansSeeder.java`.
- **UPD** `service/AdminSubscriptionService.java`, `model/User.java`.
- **NEW** `frontend/src/pages/Subscription.jsx` (rewritten: plans from API, wallet purchase, access matrix).

## 2. Rewards / Points / Boosts / Milestones / Cards / Events
- **NEW** `rewards/model/*` (PointsAction, PointsTransaction, Mission(+Progress/Type/Status), Boost(+Type/Status), RoadStatus, RoadCard(+Instance/Category/Status), ReputationBadge, RoadEvent(+Booking/Category/Status), WalletLedgerEntry/Kind), `rewards/repository/*`, `rewards/service/*` (RewardsCoreService, RewardsAdminService, CardWalletService, EventService), `rewards/controller/*` (RewardsController, AdminRewardsController), `config/RewardsSeeder.java`.
- **UPD** `config/DataSeeder.java` (points/verification/profile-completion seeds).
- **NEW** `frontend/src/api/rewards.js`, `pages/rewards/RewardsHub.jsx`, `RoadCards.jsx`, `RoadEvents.jsx`, `pages/admin/rewards/RewardsAdmin.jsx`.

## 3. Marketplace / Experiences / Vouchers
- **NEW** `marketplace/**` — Experience, ExperienceRedemption, MarketplaceCategory, RedemptionStatus + repos + service + MarketplaceController (admin calls at `/api/admin/*`); `config/MarketplaceSeeder.java`.
- **UPD** `service/MarketplaceService.java`, `config/SecurityConfig.java` (route security).
- **NEW** `frontend/src/pages/Marketplace.jsx` (rewritten: real API, category filter, redeem modal, "my vouchers"); **UPD** `App.jsx`, `config/nav.js`.

## 4. City Hubs
- **NEW** `controller/CityHubController.java` (`GET /api/cities/hubs`), `frontend/src/pages/Hubs.jsx`; **UPD** `App.jsx`, `components/PortalShell.jsx`, `config/nav.js` (`/hubs` route + nav).

## 5. Provider Portal (full lifecycle)
- **UPD** `config/ProviderOrganizationSeeder.java` (seed provider/org/client accounts), `controller/provider/ProviderController.java` (verification endpoints), `model/provider/ProviderProfile.java`, `service/provider/ProviderService.java` (onboarding + verification submissions), `service/provider/BookingService.java` (confirm locks slot; double-book guard fixed), `repository/provider/BookingRepository.java`, `service/provider/ReviewService.java` + `model/provider/Review.java` (client submissions, one review per booking, `booking_id` column), `dto/provider/VerificationStatusResponse.java`.
- **NEW** `dto/provider/IdentityVerificationRequest.java`, `model/provider/ProviderVerificationTier.java`.
- **NEW** `frontend/src/components/provider/VerificationTierPanel.jsx`, `pages/provider/ProviderExperiences.jsx`; **UPD** `ProviderOnboarding.jsx`, `ProviderDashboard.jsx`, `ProviderPortalLayout.jsx`, `api/provider.js`.

## 6. Organization Portal
- **UPD** `controller/organization/OrganizationController.java` (managed profiles, verification, suspend/reactivate/reassign), `service/organization/OrganizationService.java` (staff roles + scope enforcement), `service/AdminOrganizationService.java`, `model/organization/Organization.java` + `OrganizationStatus.java`, `dto/organization/OrganizationVerificationStatusResponse.java`.
- **NEW** `dto/organization/OrganizationIdentityVerificationRequest.java`.
- **UPD** `frontend/.../OrganizationOnboarding.jsx`, `OrganizationDashboard.jsx`, `api/organization.js`.

## 7. Client Track (added during QA)
- **NEW** `controller/ClientBookingController.java` (`GET/POST /api/bookings`, `POST /api/bookings/{id}/cancel`), `controller/ClientReviewController.java` (`POST /api/reviews` on completed bookings), `controller/PublicListingController.java` (`GET /api/listings[/{id}]` — LIVE listing catalog + slots).
- **UPD** `service/provider/BookingService.java` (`requestAsClient`, `listMineAsClient`, `cancelAsClient`), `model/enums/NotificationType.java` (BOOKING_REQUESTED/CONFIRMED/DECLINED/COMPLETED, REVIEW_RECEIVED).

## 8. Introductions / Connections / Moments
- **UPD** `controller/IntroductionController.java` + `service/IntroductionService.java` — **NEW** `POST /api/introductions/{id}/maybe-later` (status `MAYBE_LATER`, distinct from `DECLINED`); `service/DiscoverService.java` + `CompatibilityService.java` (compatibility %/breakdown, block re-check); `repository/UserBlockRepository.java`; `frontend/src/pages/Introduction.jsx` (Maybe Later button + badge).

## 9. Admin Portal
- **UPD** `controller/AdminDashboardController.java` (aggregate dashboard), `config/AdminSeeder.java`; **NEW** `POST /api/admin/rewards/points/bonus` (via `RewardsAdminService`).
- **UPD** `frontend/src/pages/admin/Users.jsx`, `admin/Organizations.jsx`, `admin/marketplace/ProvidersPage.jsx`, `admin/discovery/DiscoveryConfig.jsx`.

## 10. Platform / auth / security
- **UPD** `security/JwtAuthenticationFilter.java`, `security/SecurityUser.java`, `service/AuthService.java`, `service/UserService.java`, `service/ProfileService.java`, `exception/GlobalExceptionHandler.java`, `model/User.java`, `model/PaymentMethodConfig.java`, `repository/UserRepository.java`, `frontend/context/AuthContext.jsx`, `components/CountryCodeSelect.jsx`, `pages/Register.jsx`, `pages/Signup.jsx`, `application.properties`, `application-prod.properties` (env-secret based, fails fast if unset).

## 11. Docs & config
- **NEW** `docs/INTERNSHIP-DELIVERABLES.md`, `SYSTEM-ANALYSIS-HANDOFF.md`, `API-CONTRACT.md` (UPD), `ROAD-NET-STRATEGY-DOC.md`, `STRATEGY-ALIGNMENT-REPORT.md`, `AUDIT-REPORT-PHASE-0..5.md`, `ROAD-NET-FULL-SYSTEM-TEST-CHECKLIST.md` (executed + results marked), `prompt/*` strategy/audit prompts, `.env.example`.
- **UPD** `.gitignore` (target/, dist/, node_modules/, .idea).

## 12. Bug fixes (this QA pass)
1. **Circular dependency** — `AccessFormulaService` no longer injects `RewardsCoreService` (now `UserRepository` only).
2. **Bean name conflict** — new marketplace beans registered as `roadMarketplaceController` / `roadMarketplaceService`.
3. **Stale DB CHECK constraints** (dumped, not renamed — fixed via `psql`):
   - `subscription_plans_tier_check`, `users_subscription_tier_check` → allow `FREE/PLUS/GOLD/PLATINUM/PREMIUM`.
   - `road_cards_category_check` → includes `PREMIUM`.
   - `notifications_type_check` → includes the 5 new booking/review types.
4. **MarketplaceSeeder** — `providerUserId` set to `0L` (NOT NULL column). Missing `providerUserId` on `marketplace_experiences` broke seed.
5. **Confirm double-book guard** — previously ANY other pending request on a slot blocked the first confirm; now only other CONFIRMED bookings block, and the slot locks after confirm.
6. **Gift boost by username** — `POST /api/rewards/boosts/gift` accepts `recipientId` OR `username`.
7. **Admin points bonus** — `POST /api/admin/rewards/points/bonus {userId, amount, reason}` (awards via `MISSION_COMPLETED`, ref `ADMIN_BONUS`, int-cast).
8. **Introduction controller** — declined/maybe-later used a nonexistent `CurrentUser.id()`; switched to `CurrentUser.get().getId()`.
9. **Registration payload** — requires `dob` (not `dateOfBirth`) on the API.

## 13. QA verification (all PASS)
- Executed `docs/ROAD-NET-FULL-SYSTEM-TEST-CHECKLIST.md` sections 1–12 via API (`/tmp/opencode/qa*.py`); all checks pass after the fixes above.
- Confirmed: auth + under-18/weak-password/dup-email guards; profile-complete one-shot; discover compatibility; intros accept/decline/maybe-later; connections `RD-` codes + discover exclusion; moments/reactions/comments; safety report/block; notifications; 4-tier plans + access matrix; full provider org lifecycle (onboarding → verify → listing → availability → booking → review → earnings/payout); org portal (managed profiles, staff scope, suspend, aggregation); admin (dashboard, verify, report actions, analytics, non-admin blocked 403).
- Backend verified running on `/api/health` = 200 with JDK 21; frontend `npm run build` passes.