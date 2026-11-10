# ROAD.rw — Feature Guide

A complete, stakeholder-facing guide to what the platform does, who can use it, and how the
pieces fit together. Companion docs: `DESIGN-SYSTEM.md` (brand/UI), `API-CONTRACT.md`
(endpoints), `SEED-DATA.md` (demo accounts), `ROAD-NET-STRATEGY-DOC.md` (product strategy).

---

## 1. What ROAD.rw is

ROAD.rw connects people across cities, borders and the diaspora, and turns those connections
into real-world experiences. The loop is:

> relationships create experiences → experiences create rewards → rewards create more relationships.

The product is built around **connections, not swiping**. Members complete a profile, get
verified, discover compatible people, request an introduction, chat, and meet — online and
through events, hubs and marketplace experiences.

---

## 2. Accounts and access

| Audience | Portal | Entry point |
|---|---|---|
| Members | Member portal | `/discover` |
| Local businesses / hosts | Provider portal | `/provider` |
| Organisations / agencies | Organisation portal | `/organization` |
| Platform staff | Admin console | `/admin` |

Four member tiers drive the **Access Formula** (STRATEGY §15): `FREE`, `PLUS`, `GOLD`,
`PLATINUM` (`PREMIUM` is a legacy alias normalised to `PLATINUM`). Subscription opens the
door; earned **Road Status** determines how far you can go.

---

## 3. Getting started

1. **Register** at `/register` (or the partner flow at `/signup`) — username, email, password,
   account type. Passwords are validated and usernames must be unique.
2. **Verify email** — a branded, logo-embedded email with a verification code is sent
   automatically. See `/verify-email`.
3. **Onboarding** at `/setup` — a guided wizard: photo, basics, location, interests,
   intentions and preferences. Profile completion unlocks discovery and awards points.
4. **Trust checks** — phone verification and identity/selfie verification raise the trust score
   and appear as trust signals across the platform.

Forgot your password? `/forgot-password` sends a reset link/code; `/reset-password` sets a new
one. All account email is sent from the platform's real mailbox with the ROAD.rw logo.

---

## 4. Discovery and matching

- **`/discover`** ranks members by a compatibility percentage (shared interests, intentions,
  languages, location, life-stage). A fairness rotation ensures new members are seen.
- **Filters** — country, age range, intention, language, gender.
- **Interactions** — send an **Introduction** (`/introduction`), like, or connect. Pending,
  received and connected states are reflected on each card.
- **Verification and trust** — verified members carry a trust badge; the Access Formula targets
  verified-only first contact, keeping the network high-trust.
- **Passport badge** — members currently travelling show a "Coming to …" badge.

---

## 5. Connections and messaging

`/connection` is the conversation hub:

- **Real-time chat** over WebSocket with presence (online/offline), delivery, read receipts
  and **typing indicators** ("X is typing…").
- **Attachments** — images, video and files with inline previews (a Plus+ privilege in the
  Access Formula).
- **Reply, edit, delete, search** within a conversation.
- **Voice and video calls** — peer-to-peer WebRTC with full signalling
  (`offer/answer/ICE/cancel/end/reject`), ringing and in-call controls.
- **Unread counters** surfaced in the sidebar and portal shell.

---

## 6. Moments

`/moments` is the social feed: post text, photos and video, react, comment, and discover
what's happening across the community. Recent public moments are also featured on the landing
page (real data, no fabricated numbers).

---

## 7. Experiences: Hubs, Marketplace and Events

- **City Hubs** (`/hubs`) — location-based community spaces.
- **Marketplace** (`/marketplace`) — experiences and services from verified providers:
  browse listings, check availability, book, pay (mock gateway) and review.
- **Road Events** (`/rewards/events`) — curated events, some tier-gated (premium events),
  with booking, cancellation and check-in.

Providers manage their business in the **Provider portal** (`/provider`: onboarding, listings,
availability, bookings, reviews, earnings, safety). Organisations/agencies manage rosters,
listings, bookings and staff scopes in the **Organisation portal** (`/organization`).

---

## 8. Rewards economy

`/rewards` (Rewards Hub) and `/rewards/cards` (Road Cards) implement the reward economy:

| Component | What it does |
|---|---|
| **Road Points** | Earned for profile completion, connecting, contributing, purchases and referrals. |
| **Road Status** | `ROOKIE → … → ROAD STAR` status bands earned from points; unlocks earned privileges on top of any tier. |
| **Badges** | Generous, Wealth and achievement badges. |
| **Missions** | Time-boxed goals with claimable rewards. |
| **Boosts** | Earned/purchased visibility multipliers; can be **gifted** to another member. |
| **Road Cards** | Collectible cards with rarity; **send/gift** cards, accept, and withdraw once collected. |
| **Referrals** | Every member gets a referral code. Applying a code links accounts; the referrer earns points (quality-referral pipeline), including a bonus when the referred member becomes a paying subscriber. |
| **Road Wallet** | Points/balance ledger with top-up and spend history powering cards, boosts and subscriptions. |

---

## 9. Subscription — the Access Formula

| Feature | Free | Plus | Gold | Platinum |
|---|---|---|---|---|
| Basic matching | ✓ | ✓ | ✓ | ✓ |
| Unlimited likes | — | ✓ | ✓ | ✓ |
| Boosts | Limited | More | More + Status bonus | Maximum |
| Premium events | — | Status-dependent | ✓ | ✓ |
| VIP experiences | Status | Status | Status | Status |
| Priority visibility | Earn via Status | ✓ | ✓✓ | ✓✓✓ |
| Premium Road Cards | — | ✓ | ✓ | ✓ |
| Rewinds | — | ✓ | ✓ | ✓ |
| **"I am Coming" (Passport)** | — | ✓ | ✓ | ✓ |
| Messaging (verified only) | ✓ | ✓ | ✓ | ✓ |
| Sending pictures/video | — | ✓ | ✓ | ✓ |
| Generous & Wealth status | — | — | ✓ | ✓ |

Manage your plan at `/subscription`. Entitlements are resolved centrally by
`AccessFormulaService`, so every feature gate stays consistent across the app.

---

## 10. Passport — "I am Coming" travel mode

Available to **Plus and above**. At `/passport` a member announces:

- **Destination** country and city/area
- **Arrival** and optional **departure** dates
- An optional **note** ("what are you in town for?")

While a trip is upcoming or in progress, discovery treats the destination as that member's
temporary location: they are matched with people there, and other members see a
"Coming to {city}" badge on their card. Clearing the trip restores the home location.
The Free tier sees an upgrade prompt instead of the form.

---

## 11. Profile, preferences and settings

- **`/profile`** — your public profile: photo, background, bio, languages, interests,
  intents, stats and media.
- **`/preferences`** — the discovery preferences you can change at any time (geo scopes,
  intentions, diaspora bridge and intercontinental mode). Onboarding-critical data (gender,
  date of birth, country) is intentionally locked after completion. Unsaved changes are
  guarded.
- **`/settings`** — account, notifications, privacy and visibility controls.
- **`/safety`** — block, report and safety resources; every member and provider has access.

---

## 12. Trust, safety and privacy

- Email and phone verification, plus identity/selfie verification with a trust score.
- Verification-only first messaging and media-sending gates.
- Block and report flows with an admin **abuse queue** and **spot-check** tooling.
- Media moderation, compliance and privacy administration in the admin console.
- Secrets are environment-sourced; the `prod` profile refuses to boot without them and
  validates (never mutates) the schema.

---

## 13. Notifications

Every in-app event (new introduction, message, connection, reward, booking, safety action)
creates a notification at `/notifications` and is **mirrored to email** with the branded
template. Push/websocket updates keep the badge current in real time.

---

## 14. Admin console

`/admin` centralises operations: users and verifications, media moderation, matches and the
abuse queue, match weights, discovery configuration, moments, listings/providers,
bookings, payments, reviews, reports, safety, compliance, organisations, privacy, subscriptions,
notifications, content, analytics, rewards (cards, missions, events) and platform settings.

---

## 15. Where to go next

- **API details** — `docs/API-CONTRACT.md`
- **Brand rules** — `docs/DESIGN-SYSTEM.md`
- **Demo accounts & data** — `docs/SEED-DATA.md`
- **End-to-end test checklist** — `docs/ROAD-NET-FULL-SYSTEM-TEST-CHECKLIST.md`
