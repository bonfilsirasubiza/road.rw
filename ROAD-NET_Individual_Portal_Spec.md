# ROAD.rw — Individual Portal: Page & Functionality Specification

**Account type covered:** INDIVIDUAL — a person looking for Love, Marriage, Serious Relationship, Friendship, Companionship, or International Connection (Section 4A of the brief).
**Companion documents:** `ROAD-NET_Admin_Portal_Spec.md` (Admin), `ROAD-NET_Provider_Portal_Spec.md` (Provider).

---

## 0. Analyst's Framing

The Individual Portal is built around the brief's explicit funnel (Section 15):

```
Discover → Understand → Compatibility → Introduction → Mutual Acceptance → Connection
```

Three design rules carry over from the brief into every page below:
1. **No primary swipe mechanic.** Discovery pages present compatibility-first cards, not a stack to flick through.
2. **Nothing beyond a stated country/general location, and no direct contact info, is ever surfaced pre-connection** (Section 11, Section 26).
3. **The platform must never claim to predict love** (Section 13) — any "match" or "compatibility" screen must show the *reasoning*, not a black-box verdict.
4. **No one enters the funnel with an incomplete profile.** Section 1's Onboarding/Authentication flow ends in a Profile-Completion Gate (1.14): only a completed profile is routed into Discover (Section 4) and the rest of the authenticated portal.

---

## 1. Onboarding, Authentication & Profile Setup

**Purpose:** Implements the full guest → authenticated-portal journey (brief Sections 5–6) as **one continuous, stateful workflow** — not disconnected screens — so that a user only ever reaches Discover (Section 4) with a fully completed profile. This section supersedes and details the previous high-level Onboarding outline; the shared navigation, validation, persistence, and security rules in **1.12–1.14** apply to every step from 1.2 through 1.11.

Sequence:

```
Landing → Registration → Account Type → Login → About You → Personal Information
   → Interests / What Brings You Here → Preferences → Languages → Final Review
   → Complete → Discover
```

### 1.1 Landing / Welcome
- Value proposition messaging ("Discover meaningful connections, not swipes")
- Two primary entry actions: **Login** and **Get Started**
- Social proof or mission statement (no fabricated user counts)
- `Get Started` → Registration; `Login` → Login page

### 1.2 Registration
- Required fields: Username, Email, Password, Confirm Password
- Validation: username required, must satisfy backend username rules, must not already exist; email required and valid, must not already exist; password must satisfy the application's security policy; confirm-password must match
- Field-level error messages shown inline on failure; `Sign Up` never proceeds while the form is invalid
- On success → Account Type Selection

### 1.3 Account Type Selection
- "How would you like to register?" — **Individual / Provider / Organisation-Agency**, single-select (radio/card style; selecting one deselects the others)
- **Individual is the only fully supported account type for this phase.** Provider and Organisation/Agency are shown but either disabled or marked **Coming Soon**
- `Next` → Login

### 1.4 Login
- Fields: Email-or-Username (either accepted), Password
- Credentials validated against the backend authentication API
- On failure: clear error message, entered identifier is preserved (not cleared)
- On success → **Profile-Completion Gate (1.14)**: incomplete profile routes into the setup flow at About You (resuming at the first incomplete step on subsequent logins); complete profile routes to Discover

### 1.5 Age Gate
- Hard 18+ enforcement (Section 5), implemented at the Date-of-Birth field in **Personal Information (1.7)**
- Validated on the frontend for UX and re-validated on the backend for security
- Rejection message: "You must be at least 18 years old to use ROAD.rw." — no partial account/profile is created for a rejected DOB

### 1.6 Step — About You (Bio)
- Page title: **About You**
- Large textarea; placeholder: "Tell us a little about yourself..."
- `Next` → Personal Information

### 1.7 Step — Personal Information
- **Gender** — select from system options
- **Date of Birth** — date picker; see 1.5 for the 18+ enforcement
- **Address** — free-text input
- **Country** — searchable selector showing country name + flag, with proper keyboard/mobile interaction (single country selection)
- `Next` → Interests

### 1.8 Step — Interests & "What Brings You Here?"
- **Interests**: multi-select, searchable, selected state visually indicated; **+ New Interest** lets the user add a custom interest not already in the system list; stored as part of the profile
- **What brings you here?**: **single-select only** (radio behavior — Section 6, Step 1 intent capture); example options: Networking, Friendship, Professional opportunities, Business, Collaboration, Other
- `Next` → Preferences

### 1.9 Step — Preferences
- Page title: **Preferences**
- Captures Sections 7–10 (Intentions, Local/National/Regional/Diaspora/Cross-Border/Intercontinental/Global geographic connection) as user-facing settings, using whichever control fits each preference (toggle, radio, checkbox, select, slider, multi-select)
- Selections persist to the profile
- `Next` → Languages

### 1.10 Step — Languages
- Searchable language list with a **+** icon to add
- Multiple languages selectable; a "Selected Languages" list is always visible
- During initial setup, languages may be freely added (the post-setup no-removal rule in Section 2 does not block additions here — it only prevents *removing* a language once the profile exists)
- `Next` → Final Review

### 1.11 Final Review
- Page title: **Final Review**
- Read-only, organized summary grouped as: Account Information (Username, Email, Account Type) · About You (Bio) · Personal Information (Gender, DOB, Address, Country) · Interests · What Brings You Here · Preferences · Languages
- **Back** returns into the step flow with every field's data intact
- **Complete** (replaces Next on this step): validates all required profile information, submits/saves the complete profile to the backend, marks the profile as completed, then redirects to Discover — the redirect only happens after a confirmed successful save
- Save failure: clear, user-friendly error message; user can retry without losing any entered information

### 1.12 Navigation & State Rules (apply to every step, 1.2–1.11)
- Every step exposes functioning **Back** and **Next** controls (**Complete** on Final Review in place of Next)
- **Back**: returns to the immediately previous step, preserves previously entered data, never resets the form, never fires unnecessary API requests
- **Next**: validates the current step, surfaces clear inline errors, blocks progression on invalid or missing required data, and only advances after successful validation
- The frontend holds onboarding state (e.g., a shared setup store/context) across the full About You → Languages sequence so no step's data is lost moving forward or backward
- Every API-dependent action (Sign Up, Login, Save Profile, Complete) shows a loading state (e.g., "Signing up...", "Logging in...", "Saving profile...", "Completing profile...") and disables its button to prevent duplicate submissions
- Errors are shown in plain, user-friendly language; raw backend exceptions or stack traces are never exposed

### 1.13 Authentication Security
- Passwords are hashed and never stored in plain text
- Backend validates credentials and protects all profile endpoints
- Frontend handles expired/invalid sessions and redirects unauthenticated users to Login
- Consent & privacy: terms/privacy-policy acceptance and explicit consent checkpoints (data use, location sharing, marketing communications) are captured during Registration/Account Type before profile setup begins
- Verification (email link, phone OTP) is offered as a trust-building prompt reachable from Profile/Verification Badges (Section 2) rather than a hard gate on this flow

### 1.14 Protected Routes & Profile-Completion Gate
- Protected paths: `/profile`, `/discover`, `/introduction`, `/connection`, `/marketplace`, `/subscription`, `/notifications`
- Unauthenticated access to any protected route → redirect to Login
- Authenticated but **incomplete** profile → routed back into profile setup (not treated as fully onboarded) rather than into the portal
- Authenticated and **complete** profile → Discover loads directly
- **This gate is the connection point between Authentication/Profile Management and the rest of the portal: no user reaches Discover (Section 4), or any other nav item, without a completed profile.**

### 1.15 Authenticated Portal Shell
Once the gate in 1.14 passes, the user lands on **Discover** (Section 4) inside the main portal shell. The nav contains: Discover, Introduction, Connection, Market Place, Profile, Subscription, Notification, Logout. For the current build phase only Discover needs to be reachable and stable end-to-end; the remaining nav items may exist as placeholder routes until their respective phases begin.

---

## 2. My Profile

**Purpose:** The individual's own editable identity, built from Section 11's profile structure.

Functions:
- **About Me** — biography editor (character-limited, guided prompts)
- **My Intentions** — multi-select editor (Marriage, Serious relationship, Dating, Friendship, Companionship, Long-distance relationship, Diaspora connection, Cultural exchange, Shared experiences — Section 7)
- **My Interests** — selectable category tags, searchable; **+ New** lets the user add a custom interest not already in the system list; multiple interests may be selected
- **My Lifestyle** — optional fields (habits, values, etc.)
- **My Languages** — multi-select, ranked by fluency (important for international matching); searchable list with a **+** to add more languages. **Post-setup rule: once a language has been added to the profile it cannot be deleted/removed — existing languages show no remove control, only additional languages may be added.**
- **My Location** — country + general region only; explicit toggle confirming exact address is never collected/shown
- **My Photos/Videos** — upload, reorder, set primary photo, authenticity guidelines shown inline, submit for moderation
- **Verification Badges** — display current status (email/phone/other), link to verification center
- **Preview as Others See It** — a read-only rendering of the public profile
- **Profile completeness meter** — nudges toward higher compatibility accuracy

---

## 3. Preferences & Geographic Connection

**Purpose:** Captures Sections 8–10 (Local/National/Regional/Diaspora/Cross-Border/Intercontinental/Global) as first-class, user-controlled settings — not hidden logic.

Functions:
- **"Where do you want to connect?"** selector: Local, National, Regional, Diaspora, Cross-Border, Intercontinental, Global (multi-select)
- **Diaspora Bridge setup** (Section 9): "I live in ___, my origin is ___, I want to connect with ___" wizard
- **Intercontinental Mode** (Section 10): explicit continent-pair opt-in (e.g., Africa ↔ Europe)
- **Age range, distance, and other match filters** default settings
- **Preference weighting hint** — optional: let the user indicate what matters most to them (feeds compatibility engine, not exposed as raw numbers)

---

## 4. Discover

**Purpose:** The non-swipe discovery surface (Section 15) — the portal's signature page.

Functions:
- Compatibility-ranked card feed (not a binary swipe deck)
- Each card shows: photo, name/age, country/region, top shared intentions, and a compatibility percentage
- Filters accessible inline (reuses Search filters, Section 30): country, region, age range, gender, intention, language, interests, diaspora, distance, long-distance preference, verified status
- "Discover via Moments" entry point (bridges to Section 19's moment-based discovery)
- Save/shortlist a profile without sending an introduction
- Report/Block accessible directly from any card (Safety-first placement)

---

## 5. Match & Compatibility Detail

**Purpose:** Implements Sections 12–14 — transparent, explainable scoring, never a "we predict love" claim.

Functions:
- Compatibility Indicator breakdown (Section 12 example): scored sub-categories — Relationship intention, Geographic preference, Interests, Lifestyle, Languages, Long-distance preference, Other preferences — each shown with sub-score, not just a final percentage
- **"Why You May Connect"** explanation panel (Section 14): plain-language summary of shared attributes
- Disclaimer copy: "Our compatibility score shows how closely your stated preferences and interests align" (never predictive-of-love language)
- Actions: View Full Profile, Save, Introduce Yourself

---

## 6. Introductions

**Purpose:** Section 16's controlled-introduction system — the anti-harassment core mechanic.

### 6.1 Send an Introduction
- Templated/guided message composer (encourages context, e.g., "I noticed we both selected...")
- Send confirmation; no contact info exchanged at this stage

### 6.2 My Introductions — Sent
- Status tracker per sent request: Pending / Accepted / Maybe Later / Declined
- Withdraw a pending request

### 6.3 My Introductions — Received
- Incoming requests list with sender's compatibility summary
- Accept / Maybe Later / Decline actions
- Report/Block directly from an incoming request (critical safety placement)

---

## 7. My Connections

**Purpose:** Section 17 — what happens after mutual acceptance.

Functions:
- List of active Connections, each with a **Connection ID** (e.g., RD-2026-8F24)
- In-app messaging unlocked only after acceptance (progressive disclosure of communication level)
- Connection ID reference tool — "Use this ID when contacting Support"
- Option to escalate a Connection to Support/Dispute (links to Safety Center)
- Archive/unmatch a connection

---

## 8. Moments (Social Layer)

**Purpose:** Sections 18–19 — discovery through shared experience rather than photos alone.

Functions:
- **Create a Moment**: photo/text post categorized (Travel, Food, Hobbies, Culture, Celebrations, Achievements, Places visited, Activities, Personal interests)
- **My Moments feed** (manage/delete own posts)
- **Discover Moments feed**: browse others' moments, filterable by interest/category
- Engage: Like, Comment, React
- From any Moment: View Profile, Send Introduction (bridges directly into the Introduction flow, Section 19)
- Visibility control per Moment (public / connections only / private — ties to Privacy settings)
- Report a Moment/comment

---

## 9. Experience Marketplace (as a consumer)

**Purpose:** Individuals can browse and book legitimate experiences (Section 20), scoped per Section 38's responsible-design categories.

Functions:
- Browse categories: Wellness, Social, Travel, Couples (legitimate, non-sexual-service framing per §38)
- Listing detail view: description, photos, location, price, duration, provider rating
- Filter by category, location, price, date availability
- Save a listing for later
- Initiate a booking (hands off to Booking flow, §10 below)
- Leave a review after a completed experience (links to Reviews, §12 below)

---

## 10. My Bookings

**Purpose:** Section 21–22's booking/availability architecture, individual-facing side.

Functions:
- Upcoming bookings list (service, provider, date/time, status)
- Booking detail: confirmation status, price paid, cancellation policy
- Cancel/reschedule a booking (within provider-defined rules)
- Booking history (completed/cancelled)
- Post-booking prompt to leave a Review

---

## 11. Payments & Wallet

**Purpose:** Individual-facing side of Section 23's payment architecture.

Functions:
- Saved payment methods (bank/mobile money/card — simulated for MVP)
- Transaction history (subscriptions + bookings)
- Receipts/invoices download
- Refund status tracker (if applicable)

---

## 12. Reviews

**Purpose:** Section 24, consumer side.

Functions:
- Pending reviews prompt (post-completed booking/experience)
- Star rating + written review submission
- My submitted reviews (edit/delete within policy window)
- View reviews left on my own profile (if applicable, e.g., companionship context)

---

## 13. Safety Center

**Purpose:** Section 25 — mandatory and always reachable, not buried in settings.

Functions:
- **Report User** (from profile, introduction, connection, or moment)
- **Block User**
- **Report Content** (moment, comment, review)
- **Unmatch** a connection
- **Safety Information** hub — guidance content, red-flag education
- **Contact Support** — ticket submission, optionally referencing a Connection ID
- My submitted reports — status tracker (Received / In Review / Resolved)
- My blocked users list (manage/unblock)

---

## 14. Privacy Settings

**Purpose:** Section 26 — user-controlled visibility, framed as privacy-by-design.

Functions:
- Profile visibility toggle (public / limited / hidden)
- Search visibility toggle (appear in others' Discover/Search results or not)
- Location visibility granularity (country only vs. country + region)
- Who can send me introductions (everyone / verified only / no one temporarily)
- Moments default visibility
- International visibility toggle (appear in cross-border/intercontinental discovery or not)
- Data controls: download my data, request account deletion (ties to Admin's Privacy & Data Governance queue)

---

## 15. Subscription & Plan

**Purpose:** Section 28 tiers, individual-facing.

Functions:
- Current plan display (Free / Plus / Premium)
- Feature comparison table
- Upgrade/downgrade flow
- Billing history and next renewal date
- Cancel subscription

---

## 16. Notifications

**Purpose:** Section 29.

Functions:
- Notification center (introduction requests, accepted introductions, new compatible matches, comments, moment activity, booking updates, payment status, verification status, safety alerts)
- Per-category notification preferences (in-app/email toggle)
- Mark as read / clear all

---

## 17. Account Settings

Functions:
- Login/security (password change, 2FA setup, active sessions/log out of other devices)
- Language/app locale preference
- Linked verification methods management
- Deactivate vs. permanently delete account (distinct flows, both privacy-respecting)

---

## Summary Table

| # | Page | Brief Section(s) Implemented |
|---|------|-------------------------------|
| 1 | Onboarding, Authentication & Profile Setup | §5, §6 |
| 2 | My Profile | §11 |
| 3 | Preferences & Geographic Connection | §7, §8, §9, §10 |
| 4 | Discover | §15, §30 |
| 5 | Match & Compatibility Detail | §12, §13, §14 |
| 6 | Introductions | §16 |
| 7 | My Connections | §17 |
| 8 | Moments | §18, §19 |
| 9 | Experience Marketplace (consumer) | §20, §38 |
| 10 | My Bookings | §21, §22 |
| 11 | Payments & Wallet | §23 |
| 12 | Reviews | §24 |
| 13 | Safety Center | §25 |
| 14 | Privacy Settings | §26 |
| 15 | Subscription & Plan | §28 |
| 16 | Notifications | §29 |
| 17 | Account Settings | §34 (security) |

---

## MVP Build Priority (aligned to Section 40 checklist)

1. **Onboarding, Authentication & Profile Setup (Section 1, full 1.1–1.15 flow) + My Profile + Preferences** (Registration, Profile, Intentions, Preferences checklist items). This phase must be built and verified end-to-end — Guest → Registration → Individual → Login → About You → Personal Information → Interests → Preferences → Languages → Final Review → Complete → Discover — including the Profile-Completion Gate (1.14), before any Discover functionality is implemented.
2. Discover + Match/Compatibility Detail (Search, Discovery, Compatibility, Why-we-match) — begins only once step 1 above is fully tested and confirmed working, per current development scope.
3. Introductions + My Connections (Introduction request, Accept/decline, Connection)
4. Moments (Comments/reactions)
5. Experience Marketplace + My Bookings (Service listing, Availability, Booking)
6. Safety Center (Verification concept, Report, Block) — required, build early rather than last despite being listed last in the checklist, since it gates safe use of everything above it
7. Notifications, Privacy, Subscription, Account Settings — architecture-complete but can be minimal for MVP demo
