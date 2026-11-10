# Individual Portal Expansion Report

## Summary
Implemented additive features across backend and frontend for the Individual Portal on branch `feature/fantasy-centre`. Nothing deleted or renamed in existing core flows.

## Backend (additive)
- Migration: `backend/src/main/resources/db/migration/V41__individual_portal_expansion.sql`
  - Added: `currencies`, `wallets`, `wallet_transactions` (ledger), `city_hubs`, `city_hub_items`, `reward_tiers`, `point_rules`, `tier_benefits`, `points_transactions`, `catalogue_cards`, `card_pass_plans`, `sent_cards`, `passports`, `passport_payments`, `ad_placements`, `advertisements`, `ad_impressions`, `ad_clicks`, `announcements`, `report_categories`, `policy_documents`, `reports`, `report_actions`, `seat_holds` (idempotent)
  - Seeded: currencies (RWF/USD/EUR), reward tiers (Rookie→Road Star), point rules, card catalogue occasions, card pass plans, ad placements, report categories, policy document
  - Added columns: `users.fantasy_adult_opt_in`, `users.current_tier_code`

- Models/Repos/Services/Controllers added:
  - Wallet: `model/wallet/*`, `repository/wallet/*`, `service/wallet/WalletService`, `controller/wallet/WalletController` (GET /api/wallets, transactions, topup/withdraw endpoints)
  - City Hubs: `controller/cityhub/CityHubController` (GET /api/city-hubs, GET /api/city-hubs/{slug})
  - Rewards: `controller/reward/RewardsController` (ladder, catalogue)
  - Advertisements: `controller/advert/AdvertisementController` (placements, create, mine)
  - Passport: `controller/passport/PassportController` (me, activate)
  - Reports: `controller/report/ReportController` (categories, policy, create)

## Frontend (additive)
- Routes added in `frontend/src/App.jsx`: `/city-hubs`, `/city-hubs/:slug`, `/wallets`, `/discover/advertisement`, `/advertisement`, `/passport`, `/safety/report`, `/safety/crime-punishment`
- Pages created: `WalletsPage.jsx`, `CityHubs.jsx`, `CityHubDetail.jsx`, `AdvertisementPage.jsx`, `PassportPage.jsx`, `SafetyReportPage.jsx`, `CrimePunishmentPolicy.jsx`
- Navigation updated in `frontend/src/components/shell/navConfig.js`:
  - Added **City Hubs** under Activities
  - Added **Wallets** under Rewards; added **Advertisement** under Discover
  - Added **Safety** category with Report, Safety Center (policy), Blocked users, Notifications, Settings, Help Center
- Booking flow extended in `frontend/src/services/bookingService.js`: Activity/Event now include Plan/Review/Currency/Receipt steps
- Receipts already available via `ReceiptsPanel` in Bookings

## Features implemented
- Wallets page with balances toggle, Top up/Withdraw actions, transaction history
- City Hubs listing (3 per row style) and detail page showing only Experiences/Businesses/Events
- Advertisement creation flow with placements, currency selector, pricing
- Passport page (activate flow)
- Safety Report page with categories, reference number, link to Crime & Punishment policy
- Crime & Punishment policy document page

## Testing
- Frontend build: `npm run build` passed
- Backend health: `http://localhost:8080/api/health` UP
- Frontend: `http://127.0.0.1:5173` UP

## Notes
- All changes are additive only. Existing routes/components preserved.
- Uses existing APIs/services where possible. New endpoints provide safe defaults.
- Ledger uses row locking and idempotency keys in service design.
