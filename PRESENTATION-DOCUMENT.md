# ROAD.rw — Complete Platform Presentation Document

> **What this document does:** It walks through every page of the ROAD.rw platform start to finish — the Landings page, the Authentication (Register/Login) process, the Individual Dashboard, the Provider Portal, the Organization Portal, and the SuperAdmin Portal. Every feature is described step by step, with **real sample test data** you can type into the forms to verify that the platform works correctly. This is both a demo script and a full feature reference.

---

## TABLE OF CONTENTS

1. [Project Overview](#project-overview)
2. [Landing Page (Public Website)](#1-landing-page--public-website-)
   - The Home Page (Hero)
   - About Us
   - How It Works
   - Features
   - Safety Center
   - Experiences
   - Community
   - Footer
3. [Authentication Process](#2-authentication-process)
   - Register (Create Account)
   - Login
   - Email Verification
   - Forgot / Reset Password
   - Sample Test Credentials
4. [Individual Dashboard](#3-individual-user-dashboard)
   - Profile Page (6 tabs)
   - Discover (Matching)
   - Marketplace (Vouchers)
   - Moments (Social Feed)
   - Messages / Connections (Chat + Calls)
   - Introductions
   - City Hubs
   - Rewards (Road Cards & Events)
   - Notifications
   - Safety Center
   - Subscription / Plans
   - Settings
   - Setup Wizard
5. [Provider Portal](#4-provider-portal)
   - Provider Dashboard
   - Onboarding
   - My Listings
   - My Bookings
   - My Earnings
   - My Reviews
   - Provider Experiences
   - Provider Safety Center
   - Sample Provider Test Data
6. [Organization Portal](#5-organization-portal)
   - Organization Dashboard
   - Organization Profile / Onboarding
   - Managed Profiles
   - Organization Listings
   - Organization Bookings
   - Organization Earnings
   - Organization Reviews
   - Organization Safety
   - Organization Staff
   - Organization Calendar
   - Sample Organization Test Data
7. [SuperAdmin Portal](#6-superadmin-portal)
   - Users Management
   - User Detail
   - System Settings
   - Subscriptions
   - Sample Admin Test Data
8. [End-to-End Test Walkthrough](#7-end-to-end-test-walkthrough)

---

## PROJECT OVERVIEW

ROAD.rw is a **global community platform** that connects people through **genuine relationships, real experiences, and verified trust**. It is not just a dating app — it is a full ecosystem with four different user roles:

| Role | Who it is for | What they can do |
|------|--------------|------------------|
| **Individual** | Any person looking to discover, match, and connect with others | Browse matches, send introductions, chat, share moments, buy experiences with wallet vouchers, report/block users |
| **Provider** | A professional (or agency) that sells real experiences (tours, wellness, events, massage, etc.) | Create listings, set availability, accept bookings, earn money, reply to reviews, verify identity |
| **Organization** | An agency or enterprise that manages multiple providers under one roof | Create managed profiles, assign staff, view consolidated bookings/earnings/reviews, suspend profiles |
| **SuperAdmin** | Platform administrators | Manage every user on the platform, moderate accounts, configure system settings, view security events, toggle feature flags, manage integrations, approve verifications |

The platform is built on a **Trust & Safety** foundation: every profile is verification-based, every conversation is encrypted, and every transaction is trackable.

---

# 1. LANDING PAGE  (Public Website)

The Landing Page is the **public website** that any visitor sees before logging in. It is a single scrolling page made of several sections, plus a top navigation bar and a footer. Every section is explained below.

## 1.1 The Top Navigation Bar (Navbar)

Located at the very top of the screen. It contains:

| Element | What it does | What information it shows |
|---------|--------------|---------------------------|
| **ROAD.rw logo** | Brand mark; clicking it returns you to the home page (`/`) | The "LogoTipo" component renders the brand name + tagline |
| **Discover** (link) | Takes the visitor to the Discover matching page | This requires a login, so it redirects to the auth flow if the visitor is not signed in |
| **Marketplace** (link) | Takes the visitor to the Experience Marketplace | Requires a login |
| **Moments** (link) | Takes the visitor to the social Moments feed | Requires a login |
| **Connections** (link) | Takes the visitor to the Messages/Chat area | Requires a login |
| **About / How it works / Features / Safety Center / Experiences / Community** (links) | These are the **footer sub-pages** described below | Each one renders its own dedicated section inside `LandingContent` |
| **Log in** button | Goes to `/login` | The login form (see section 2.2) |
| **Get Started** button | Goes to `/register` | The registration form (see section 2.1) |

## 1.2 The Home Page (Hero Section)

The first thing a visitor sees. It answers the question **"What is this platform and why should I join?"**

| Feature | What it shows | Explanation |
|---------|--------------|-------------|
| **Hero headline & sub-text** | A bold tagline such as *"Find genuine connection across borders"* | Immediately communicates the platform's purpose: connecting real people across countries and cultures |
| **Primary call-to-action (CTA)** | A big **"Get Started"** button | One click sends the visitor to the registration page |
| **Secondary CTA** | A "Learn more" / "Explore how it works" link | Scrolls down to the rest of the home content |
| **Hero imagery** | Photographs of people meeting, laughing, traveling | Emotional proof that the platform is about real human connection |

**Who this page represents:** The casual visitor who has never heard of ROAD.rw. It gives them a one-line value proposition: *"A global community built on trust, real experiences, and genuine connection."*

## 1.3 Trust Strip

A horizontal band of badges/claims that appears right under the hero. It lists the core promises of the platform, one per icon:

| Badge | Meaning |
|-------|---------|
| ✅ **Verified Profiles** | Every member is photo-verified so you always know who you are talking to |
| 🌍 **180+ Countries** | Geography is never a barrier; you can connect locally or across continents |
| ⚡ **Smart Matching** | The compatibility engine pairs you based on values, interests, and goals |
| 👥 **2M+ Members** | A growing global community of real people looking for genuine relationships |

**Who this represents:** The skeptical visitor. This section removes doubt by listing quantifiable trust signals.

## 1.4 Possibilities Grid

A grid that describes the different ways you can use the platform:

| Possibility | Explanation |
|-------------|-------------|
| **Find Romance** | Match with people who share your values and intentions (marriage, serious relationship, dating) |
| **Build Friendships** | Meet friends across the world for cultural exchange and companionship |
| **Share Moments** | Post updates and react with the community feed (like a social network) |
| **Buy Real Experiences** | Use your Road Wallet to redeem vouchers at restaurants, hotels, adventures, tours, and events |
| **Connect with Providers** | Book a real-world experience offered by a verified provider |
| **Join an Agency** | Organizations can manage multiple providers and operate under one umbrella |

Each card is clickable and leads to the relevant logged-in feature (or the registration page if the visitor is not signed up).

## 1.5 Why ROAD.rw Section (Bottom of Home)

A four-card comparison that justifies choosing this platform:

| Card | Content |
|------|---------|
| **Verified Profiles** | Every member is photo-verified |
| **180+ Countries** | Global reach |
| **Smart Matching** | Compatibility score based on values, interests, goals |
| **2M+ Members** | Active community |

Below the cards there is a **single Call-To-Action banner** with the message:
> *"Start your journey today — Free to join, no subscriptions required. One global community."*

and a **Get Started** button that goes to `/register`.

## 1.6 Sub-Pages (Footer Links)

The navigation also exposes four dedicated pages (rendered through `LandingContent`). Each is a standalone scrollable section:

### /about — About Us
- Tells the story of ROAD.rw: why it was founded, the mission (*"bridging people across borders through trust"*), and the values (authenticity, safety, community).
- Shows team/company information and possibly statistics.

### /how-it-works — How It Works
A 3-step explainer for newcomers:
1. **Create your profile** — sign up and complete the 6-step setup wizard (photo, info, interests, intentions, languages).
2. **Get matched** — the compatibility engine scores other members 0-100% and shows you your strongest matches in Discover.
3. **Connect & explore** — send an introduction, start a chat, make a call, share moments, or book a real experience with a provider.

### /features — Features
A complete catalogue of every capability:
- Smart matching & compatibility breakdown
- Verified profiles
- Secure chat with voice/video calls
- Social Moments feed
- Experience marketplace & wallet
- Provider & organization listings
- Safety center (report, block, moderation)
- Subscription tiers (Free / Plus / Premium)

### /safety-center — Safety Center (public)
The public-facing version of safety. It tells visitors:
- The platform has a moderation team reviewing reports.
- Profiles are verified.
- Conversations are protected.
- It links to the member Safety Center (once logged in) for reporting/blocking.

### /experiences — Experiences
A public preview of the Experience Marketplace: categories like Restaurant, Hotel, Adventure, Concert, Spa, Tour, Transport, Occasion. It explains that members can redeem their wallet balance for real vouchers at real partners. Logged-out visitors see the "login to redeem" gate.

### /community — Community
Introduces the community: the Moments feed, the global member base, and the mission of cultural exchange. It links to Moments (login required).

## 1.7 Footer

The footer of every public page contains:

| Column | Content |
|--------|---------|
| **Brand** | LogoTipo + tagline + social icons (Instagram, Facebook, X, YouTube, TikTok, LinkedIn, Email) |
| **Explore** | Links to Discover, Marketplace, Moments, Connections |
| **Company** | About us, Careers, Blog, Press |
| **Support** | Safety Center, Help & FAQ, Privacy Policy, Terms of Service |
| **Bottom bar** | © ROAD.rw copyright line + "Made with ❤ for genuine connection" + a scroll-to-top button |

---

# 2. AUTHENTICATION PROCESS

The authentication flow is the gateway to every portal. It consists of: **Register → Email Verification → Login → (optional) Forgot/Reset Password**.

## 2.1 Register (Create Account) — Page `/register`

This page is split into two columns:
- **Left column** — a rotating image slider with inspiring quotes ("Every great journey begins with a single hello", "Your safety, first", etc.).
- **Right column** — the account creation form.

### What every field means + how to fill it for a test

| Field | What it means | Rules | Sample value for testing |
|-------|--------------|-------|--------------------------|
| **Username** | Your unique public handle shown as `@username` | 3–30 characters; must **start with a letter**; only letters, `_` and `.` allowed — **no numbers**, no spaces, no hyphens (rules enforced live + against the server) | `kevine.test` |
| **Email** | Your login identifier and where verification codes are sent | Must be a valid email format; checked live for duplicates; lower-case is normalised | `kevine.test@example.com` |
| **Password** | Your secret key to the account | At least 8 characters, one uppercase letter, one number, and one special character (the strength bar shows 0-4/4, one segment per rule) | `Test@12345` |
| **Confirm password** | Re-type the password exactly | Must match the Password field exactly | `Test@12345` |

**Live validation features you will see while typing:**
- **Username availability** — as soon as you type 3+ characters, a tick or "Already taken — choose another" message appears under the field (this calls the server in the background).
- **Email availability** — same live check for the email.
- **Password strength meter** — 4 bar segments light up as each rule is satisfied; a green check appears next to each satisfied rule (8+ characters, uppercase letter, number, special character).
- A green **security notice** under the form: *"Your password is stored securely hashed. We'll never share it — and you can reset it anytime from the login page."*

### How to submit for testing
1. Fill all four fields with the sample values above.
2. Click **"Create my account"**.
3. Expected behaviour: the button shows a spinner while the request runs, then you are **auto-logged in** and redirected to the **Email Verification** page (`/verify-email`), with a success toast: *"Welcome to ROAD.rw, Kevine Test!"*

> ⚠️ **Registration automatically creates an INDIVIDUAL account.** Provider and Organization accounts are created later through their own onboarding flows (sections 4 and 5), OR by registering a fresh user and upgrading in the profile.

### Sample register forms for every role (already known to work)

**Individual (public register form):**
```
Username:  kevine.test
Email:     kevine.test@example.com
Password:  Test@12345
Confirm:   Test@12345
Account type (auto-set): INDIVIDUAL
```

**Provider (created after login via Provider Onboarding — section 4):**
```
Username:     amara.diallo
Email:        amara.diallo@example.com
Password:     Password123!
Click:        "Continue as Provider"  (onboarding flow)
```

**Organization (created after login via Organization Onboarding — section 5):**
```
Username:     idrissa.kone
Email:        idrissa.kone@example.com
Password:     Password123!
Click:        "Continue as Organization"  (onboarding flow)
```

## 2.2 Verify Email — Page `/verify-email`

After registration you are taken here to prove you own the email address.

| Element | What it does |
|---------|--------------|
| **Verification code input** | A 6-digit one-time code displayed under the form as `OTP` ("one-time password") |
| **Resend code** | Sends a new code |
| **Verify button** | Confirms the code; turns your account into a verified email account |

**For testing:** Backend seeds and dev environment log the OTP / use a known code. In the demo, the code is typically displayed in the server console or a fixed test code like `123456`. Enter the code, click Verify — a success message appears and you continue into the profile setup wizard.

## 2.3 Login — Page `/login`

Returning members sign in here.

| Field | What it means | Rules | Sample value |
|-------|--------------|-------|--------------|
| **Email or username** | Either your email OR your unique username works | Must not be empty; if it contains `@` it must be a valid email | `kevine.test@example.com` OR `kevine.test` |
| **Password** | Your secret key | Required | `Test@12345` |
| **Remember me** checkbox | Stores your email/username in `localStorage` so the next visit pre-fills it | Optional | ☑ tick it |
| **Forgot your password?** link | Goes to `/forgot-password` | — | — |

**Behaviour after clicking Log In:**
- If correct: you are redirected to the **dashboard of your role** — Individual users go to `/discover` (or `/setup` if their profile is still incomplete), Providers go to `/provider/dashboard`, Organizations go to `/organization/dashboard`, Admins go to `/admin/dashboard`. A toast says *"Welcome back, Kevine Test!"*.
- If wrong: a clear error is shown ("Login failed. Please try again."), no account details leak.
- A security notice under the form: *"Your account is protected with JWT-secured sessions."*

### Sample login credentials (from the seed data)

| Role | Email | Password |
|------|-------|----------|
| **Individual** | `kevine.test@example.com` | `Test@12345` (or any freshly registered) |
| **Provider** | `amara.diallo@example.com` | `Password123!` |
| **Provider (pending verification demo)** | `lena.fischer@example.com` | `Password123!` |
| **Organization owner** | `idrissa.kone@example.com` | `Password123!` |
| **Organization manager** | `zoe.barrett@example.com` | `Password123!` |
| **Organization scoped staff** | `karim.benali@example.com` | `Password123!` |
| **SUPER_ADMIN** | `admin@gmail.com` | `Admin@12345` |

### Extra seed data (for richer demos)

**More provider accounts** (all `Password123!`):
- `tomasz.nowak@example.com` — Krakow Heritage Walks (Travel)
- `yin.mei@example.com` — Mai Thai Massage Atelier (Massage)
- `gabrielle.rousseau@example.com` — Riviera Couples Atelier (Couple Experience)
- `omar.salim@example.com` — Beirut Rooftop Socials (**suspended** — good for testing suspension behaviour)
- `valeria.santos@example.com` — Pelorinho Histórico Walks (Cultural)

**More individual clients** (all `SeedPass123!` — these are the `DataSeeder` accounts, whose dev password differs from the provider/org password):
- `camille.laurent@example.com` (France) — booked + reviewed, filed a safety report
- `noah.adeyemi@example.com` (Nigeria)
- `priya.raghavan@example.com` (India)
- `mateo.almeida@example.com` (Brazil)
- `hana.kobayashi@example.com` (Japan)

**Organization demo accounts:**
- `aisha.mensah@example.com` — Owner, Aurora Wellness Collective
- `kwesi.owusu@example.com` — Manager, Aurora Wellness Collective
- `thabo.ndlovu@example.com` — Owner, Jozi Culture Collective (PENDING verification — good example)

## 2.4 Forgot Password — Page `/forgot-password`

| Step | What happens |
|------|-------------|
| 1 | Enter your registered **email** |
| 2 | Click "Send reset link" — a reset token/code is sent to your email |
| 3 | Open the email, copy the token, go to `/reset-password` |
| 4 | Enter the **new password** twice |
| 5 | Submit — the password is updated and you can log in with the new one |

**Test values:**
```
Email:    kevine.test@example.com
New pass: NewPass@6789
Confirm:  NewPass@6789
```

---

# 3. INDIVIDUAL USER DASHBOARD

After an Individual logs in, they are sent to `/discover` (their profile is complete) or `/setup` (first-time wizard). The portal layout is a **left sidebar + top bar + main content area**, with these navigation items:

```
Discover            → /discover
Moments             → /moments
Introduction        → /introduction
Connection          → /connection
Market Place        → /marketplace
City Hubs           → /hubs
Rewards             → /rewards
Safety              → /safety
Profile             → /profile
Subscription        → /subscription
Notification        → /notifications
Settings            → /settings
```

Each is explained below, feature by feature.

---

## 3.1 My Profile — `/profile`

The profile page is divided into **6 tabs**, plus a quick-links bar at the bottom.

### Tab 1: My Profile (public identity card)

| Feature | What it shows / does |
|---------|----------------------|
| **Cover banner** | A full-width background image. A "Change background" button lets you upload a new image (JPG/PNG/WebP/GIF). |
| **Avatar photo** | Your circular profile photo. A camera button over the corner lets you upload a new one. Both images are stored securely on the server. |
| **Display name + Edit** | Your public name. Click **Edit**, type a new name, click **Save**. |
| **@username** | Your unique handle (not editable). |
| **Identity chips** | Small pill badges showing: *Verified / Not verified*, location (city, country), date of birth, gender, languages. |
| **Email line** | Shows your registered email. |
| **Bio** | A short paragraph about you (set during onboarding). |
| **Stats cards** | Three counters: **Connections** (how many people you are connected to), **Moments** (how many moments you posted), **Languages** (how many languages you speak). |
| **Profile information (locked)** | Immutable facts used for compatibility: Gender, Date of Birth, Country, City, Address, Phone Number — each shown with a 🔒 lock icon because they **cannot be changed after completion**. These drive your compatibility score. |
| **Where I want to connect** | Your geographic scope preferences (e.g. "Within my country", "Regional", "Global"). |

**Test steps:**
1. Click the camera on the avatar → upload `myphoto.jpg` → the picture updates.
2. Click **Edit** next to the name → change to `Kevine Uwase` → Save → the header updates instantly.
3. Scroll the "Profile information" card — note the 🔒 locks on Gender/DOB/Country/City/Phone.

### Tab 2: My Interests

Shows the interests you chose during onboarding (used to calculate compatibility, worth up to 15 points). Displayed as pills. **Locked** — cannot be edited after profile completion.
Example: `Music`, `Travel`, `Photography`, `Cooking`, `Hiking`.

### Tab 3: My Preferences

Shows your relationship/compatibility preferences:
- **Where I want to connect** (geographic scopes)
- **What brings you here** (reason for joining, e.g. "I'm looking for a serious relationship" / "Friendship" …)
- **Intercontinental mode** (e.g. `ALLOWED` / `NOT_PREFERRED`)

### Tab 4: My Intentions

Your relationship intentions selected during onboarding (Marriage, Serious Relationship, Dating, Friendship, Companionship, Long Distance, Diaspora Connection, Cultural Exchange, Shared Experiences). Displayed as pills, **locked**.

### Tab 5: My Languages

| Feature | What it does |
|---------|--------------|
| **Language list** | Your saved languages, shown as pills |
| **Add languages** | A searchable picker of world languages; click to add. |
| **Rule** | You can **only ever add** languages — never remove them. Each language adds to compatibility (up to 10 points). |

**Test:** Type `Swahili`, click it → a success toast "Language added." and the pill appears.

### Tab 6: Verification

Shows your verification status:
- If verified → green pill "Verified" with a check.
- If not verified → grey pill "Not verified".
- Helper text: *"Email and phone verification will be introduced in a future phase."*

### Quick Links (bottom of Profile page)

| Link | Goes to | Purpose |
|------|---------|---------|
| **Find new connections** | `/discover` | Explore strong matches |
| **Open Messages** | `/connection` | Chat, calls and read receipts |
| **Safety Center** | `/safety` | Report, block and review status |

---

## 3.2 Discover (Smart Matching) — `/discover`

This is the heart of the matching experience. The screen shows a grid of **match cards**.

### Match Card — everything on one card

| Element | Explanation |
|---------|-------------|
| **Photo + name** | The member's photo (or initial), their display name, and a small verified `✓` badge |
| **Compatibility ring** | A circular ring that fills from 0% to 100% — the **compatibility score** |
| **Status pill** | `Connected` (green) / `Awaiting reply` or `Pending response` (amber) / `Ready to connect` (purple) / `Unavailable` (grey) |
| **Location** | `City, Country` with a map-pin icon |
| **"Why this match" button** | Opens the **Compatibility Breakdown** modal (see below) |
| **Action buttons** | `Block` (✕), and either `Introduce` (💛), `Connected` (✓, disabled), `Awaiting` (⏳, disabled) or `Unavailable` (disabled) |

### Compatibility Breakdown modal

When clicked, a popup explains **exactly why** this person scored X% with you. A breakdown bar for each category:

| Category | Max points |
|----------|-----------|
| Relationship Intention | 25 |
| Geographic Preference | 10 |
| Interests | 15 |
| Lifestyle | 15 |
| Languages | 10 |
| Long-distance Preference | 5 |
| Other Preferences | 20 |

Each bar shows `score / max`. If you can introduce, a **"Send introduction"** button appears at the bottom.

### Introduce modal

| Feature | What happens |
|---------|--------------|
| Message box | Pre-filled default: *"Hello, I would like to get to know you and connect with you."* (editable, max 500 chars) |
| Subscription check | The app checks your plan (`FREE` / `PLUS` / `PREMIUM`) |
| Free-tier usage | Shows live usage: *"X of Y introductions sent today"* |
| Free-tier limit | If you hit the daily limit, a red banner appears: *"Free plan allows N introductions per day. Upgrade to Plus for unlimited likes."* with a **View Plans** button |
| Non-subscribers | If no plan, a lock message appears: *"To introduce yourself to this person, you need an active subscription."* + **View Subscription Plans** button |
| Send | Posts the introduction; the card flips to "Awaiting reply" |

### Filter Bar

Opens a panel with:
- **Country** (dropdown with flag + name)
- **Language** (dropdown)
- **Age range** (Min–Max)
- **Intention** (Marriage / Serious Relationship / Dating / Friendship / …)
- **Gender** (Male / Female / Non-binary / Undisclosed)
- **Apply Filters** and **Reset** buttons

The list always requires **minimum 75% compatibility** to be shown (`minCompatibility: 75`), and already-connected people are hidden automatically.

### Block

Clicking **Block** asks for confirmation ("Block {name}? They will no longer appear in your Discover results.") — on confirm the user is removed from your feed immediately and will never reappear.

**Test steps for Discover:**
1. Log in as `noah.adeyemi@example.com`.
2. Open Discover → a grid of candidates appears with compatibility rings.
3. Click "Why this match" on any card → the breakdown modal opens.
4. Click **Introduce** → write *"Hi! I saw we both love travel and I'd love to connect."* → Send. The card changes to "Awaiting reply".
5. Open the filter bar → set Country = Rwanda → Apply → the list narrows.
6. Click **Block** on another card → confirm → the card disappears.

---

## 3.3 Marketplace (Experience Vouchers) — `/marketplace`

The Marketplace lets you spend **Road Wallet balance** (earned via the rewards system, in Rwandan Francs `₣`) on **real-world experiences** at verified partners.

### The header band
- Title: *"Redeem your wallet on real experiences"*
- Search bar — type a keyword to filter by title, city, or partner.
- Counter pill — number of experiences matching your search.
- **Wallet balance pill** — your current `₣` balance (green).

### Two tabs

**Tab "Browse experiences":**
- A row of **category chips**: All, Restaurant, Hotel, Adventure, Concert, Spa, Tour, Transport, Occasion.
- A grid of **experience cards**, each showing:
  - Category label (coloured)
  - Progress pill: *"N / Capacity redeemed"*
  - Title + partner name
  - Location (`City · Address`)
  - Price: *"₣X per person from wallet"*
  - Description (3-line clamp)
  - **Redeem experience** button (disabled if fully redeemed)
- A trust strip under the grid: *Verified partners · Paid from your Road Wallet · Instant RD- voucher · Easy cancellation*.

**Tab "My vouchers":**
- A table of your redeemed vouchers: **Voucher code** (mono-spaced, e.g. `RD-2026-9F3A2B`), **Experience**, **City**, **Paid (₣)**, **Status** ("active").

### Redeem modal

| Step | What happens |
|------|--------------|
| 1 | Click **"Redeem experience"** on any card |
| 2 | A confirmation modal shows: city, how many already claimed, and *"Wallet will charge ₣X"* |
| 3 | Click **"Confirm redemption"** |
| 4 | A success screen appears: *"Voucher issued!"* with the **voucher code** in big mono-spaced text, plus experience / amount paid / new wallet balance |
| 5 | Click "View my vouchers" → the voucher is now in your table |

**Test steps:**
1. Log in as `camille.laurent@example.com` (has wallet balance from rewards).
2. Open Marketplace → wallet pill shows `₣…`.
3. Filter category **Hotel** → pick a hotel experience.
4. Click Redeem → Confirm → copy the voucher code → open "My vouchers" → see it listed as **active**.

---

## 3.4 Moments (Social Feed) — `/moments`

A mini social network inside the platform where members share updates and react.

### Compose / New Moment

| Feature | What it does |
|---------|--------------|
| **"New Moment" button** | Opens the compose modal |
| Text area | Write up to **2000 characters** |
| **Publish** | Posts the moment to the community feed |
| Visibility note | *"Visible to the community"* |

### Moment card (feed)

| Element | What it shows |
|---------|---------------|
| Author avatar + name + date/time | Who posted and when (`Sep 12 · 14:30`) |
| **Say hi** (for other people's moments) | Opens the **Introduce Yourself** modal pre-filled with a contextual message: *"Hi {name}, I came across your moment '…' and felt a connection. May I introduce myself?"* |
| **Report** (flag icon) | Directs to `/safety?type=moment&id={id}` to file a report |
| **Delete** (only your own) | Removes the moment permanently |
| Content text | The published update |
| **Reactions** | Emoji reaction chips with counts (`❤️ 3`, `😂 1`) |
| **React button** | Opens an emoji picker: `❤️ 😂 👍 🎉 😍 🔥`; click one to react, click again to remove it |
| **Comments (N)** | Expands a thread of comments; type + Enter or click "Post" to comment |

**Test steps:**
1. Click "New Moment" → write *"Getting ready for a great week in Kigali!"* → Publish → it appears at the top.
2. React with `❤️` → the count updates; the heart fills pink.
3. Comment *"Love this!"* → it appears under the moment.
4. On someone else's moment, click **Say hi** → edit the message → **Send introduction** → success toast.

---

## 3.5 Connections (Messages + Calls) — `/connection`

This is the real-time messaging centre. It connects only to people who **accepted your introduction** (or you accepted theirs).

### Left panel (conversation list)
- Your **connections**, sorted by most recent message.
- Each row shows: avatar (+ green online dot), display name, **last message preview**, **unread count badge**, and a typing indicator ("…is typing") when live.
- A **"Pending introductions"** section shows introductions you sent that are still awaiting a reply (amber clocks).

### Right panel (open conversation)

| Feature | What it does |
|---------|--------------|
| **Header** | Other user's avatar (online/offline), name, typing status |
| **Voice call** | Opens a voice call overlay (WebRTC) |
| **Video call** | Opens a video call overlay |
| **Search** | Opens a message search bar — type a phrase, get matching messages, click to jump to that message |
| **Report user** | Shield icon → `/safety?type=user&id=…` |
| **Messages** | Bubbles (mine = gradient right, theirs = white left), grouped by day (Today/Yesterday/date) |
| **Read receipts** | ✓ = sent, ✓✓ = read (green when read) |
| **Message menu (⋮)** | Dropdown per message: **Edit** (own text), **Delete**, **Copy**, **Reply**, **Report** (others) |
| **Reply** | Quotes the original message above the composer |
| **Attach file** | Uploads images, audio, video, PDF, Word, Excel, PowerPoint, zip (up to 50 MB) |
| **Voice message** | Records from your microphone and sends as audio waveform attachment |
| **Typing indicator** | Sends "typing" state to the other user in real time |
| **Message composer** | Text box (Enter to send, Shift+Enter newline), max 4000 chars |

### Call overlay (voice/video)
- Full-screen overlay with the other person's avatar/photo.
- **Ringing…** while outgoing; the receiver sees an incoming screen with **Accept** / **Decline**.
- Controls while active: **Mute**, **Camera on/off** (video calls), **End call**.
- A running call timer.

**Test steps (needs two logins — e.g. two browser profiles):**
1. Login A = `noah.adeyemi@example.com`; Login B = `kevine.test@example.com` (or two seeded users).
2. From A, send B an introduction in Discover → B logs in → accepts in Connections → they now see each other's conversation.
3. A sends *"Hello there!"* → B sees it with a **1** unread badge and green dot if A is online.
4. B clicks the call icon → A receives an incoming call → A accepts → call connects.
5. A sends an attachment (image) → B sees the image preview.

---

## 3.6 Introductions — `/introduction`

The control room for the introduction system — the safe, gated way members start a relationship.

| Feature | What it does |
|---------|--------------|
| **Hero counters** | Live totals for **Sent**, **Received** and **Awaiting your reply** |
| **Tabs** | `Sent` and `Received` (each tab shows the number of pending items as a badge) |
| **Intro card** | Avatar/photo, the other party's name, direction icon (→ incoming, ✉ outgoing), date + "Sent/Received" |
| **Status badge** | `Pending` (amber) / `Accepted` (green) / `Rejected` (red) / `Cancelled` / `Maybe Later` (sky) |

### Actions per card
| Who | Action | Effect |
|-----|--------|--------|
| **Incoming + pending** | **Accept** | Connects you — the other party can now message you (identity is revealed) |
| **Incoming + pending** | **Maybe Later** | Puts it aside without rejecting |
| **Incoming + pending** | **Reject** | Declines the introduction |
| **Outgoing + pending** | **Cancel** | Withdraws your introduction |
| Any (once resolved) | **Delete** | Removes the card from your view (your own list only) |

Privacy note on the page: *"Identity shared only after mutual acceptance."*

**Test steps:** Send an introduction from Discover, then log in as the recipient → open `/introduction` → the Received tab shows it as **Pending** → click **Accept** → meanwhile in the Sender's list it flips to **Accepted**.

---

## 3.7 City Hubs — `/hubs`

Aggregates everything that is happening in each supported city. Header: *"One Road, many cities — every ROAD hub aggregates the people, events, experiences, businesses and reward value living in that city."*

Each **hub card** shows:
- Hub name, e.g. "ROAD Kigali" (and other cities)
- Four live counters: **people**, **events**, **experiences**, **businesses**
- A **reward value** block (in RWF) — the combined Road-reward value available in that city

**Test steps:** Open `/hubs` → the grid of city hub cards appears from `GET /cities/hubs` → each card lists its four counters and reward value.

---

## 3.8 Rewards (Road Status, Cards & Events) — `/rewards`

The gamified economy layer: earn points, climb levels, gift cards, and spend on experiences.

| Feature | What it does |
|---------|--------------|
| **Road Points** | Your points balance (e.g. `1,240`) earned from meaningful actions |
| **Road Status ladder** | Levels: `ROOKIE` → `EXPLORER` → `CONNECTOR` → `SOCIAL` → `ADVENTURER` → `INFLUENCER` → `ROAD_STAR`, with a progress bar "*X pts to NextLevel*" |
| **Reputation badges** | `Gentleman`, `Generous`, `Wealth` badges displayed when earned |
| **Wallet** | Your spendable RWF balance |
| **Tabs** | **Status & Points**, **Milestones**, **Missions**, **History**, **Rules**, **Referral** |
| **Milestones** | Thresholds (e.g. 1,000 / 5,000 pts…) each showing "*achieved*" or "*X pts to go*" |
| **Missions** | Claimable actions → "Claim points · +N" on claim |
| **Referral** | Apply a referral code (`/rewards/referral/apply`) to get rewarded; generate your own code |
| **Boosts** | Purchase and **gift boosts** to another member by username (`/rewards/boosts/purchase`, `/rewards/boosts/gift`) |
| **Send Road Card** | Gift a collectible **Road Card** to another member from here |

Two sub-pages live under Rewards:
- **Road Cards** (`/rewards/cards`) — the collectible card catalogue you can send/gift (Premium catalogue on paid plans).
- **Road Events** (`/rewards/events`) — premium community events, ticketed/boosted by your status.

**Test steps:**
1. Open `/rewards` → see Points balance, Road Status level + progress-to-next.
2. Open the Missions tab → complete one → **Claim points** → toast "*Claimed mission · +N points*" and the balance jumps.
3. Gift a boost or Road Card to `kevine.test` → the recipient's wallet/collection updates.
4. Apply a referral code → the new points appear in History.

---

## 3.9 Notifications — `/notifications`

A list of all your platform events:

| Event type | Example content |
|------------|-----------------|
| New introduction | "Noah sent you an introduction" |
| Introduction accepted | "Camille accepted your introduction" |
| New comment | "Priya commented on your moment" |
| New reaction | "Hana reacted ❤️ to your moment" |
| New booking (provider) | "New booking request for {listing}" |
| Booking confirmed | "Your booking at {listing} was confirmed" |
| Safety action | "Your report is under review" |
| Subscription update | "Your Plus plan will renew soon" |

Each row shows an icon, the message, and a relative timestamp. There is a **mark all read** action and unread rows are highlighted.

---

## 3.10 Safety Center (member) — `/safety`

Opens with: *"Report concerns or block accounts you do not want to interact with."*

### Stat cards
- **Total reports** · **Open / pending** · **Blocked users** — live counters of your activity.

### Report or block an account (form)

| Field | What it does |
|-------|--------------|
| **Target user id** | The numeric ID of the account you are reporting/blocking |
| **Type** | `Report` or `Block` (dropdown) |
| **Reason / category** | Only shown for Report: **Harassment**, **Inappropriate content**, **Safety concern**, **Misrepresentation**, **Payment dispute**, **Other** |
| **Details** | Optional free-text explanation (max a few lines) of what happened |
| **Button** | Submits — "Submit report" for a Report, "Block user" for a Block |

Privacy note under the form: *"Your identity stays private and reports are confidential."*

### My reports & blocks (history list)
Every report/block you have filed appears here, each showing:
- `Report on user #ID · Category` (or `Blocked user #ID`)
- Your description
- Submitted date/time
- A **status badge**: `OPEN` (amber) / `UNDER_REVIEW` (blue) / `RESOLVED` (green) / `DISMISSED` (neutral)

### How the Report links work
- The **flag/Report** button on someone's moment navigates to `/safety?type=moment&id=…`.
- The **Report** entry in a message's ⋮ menu navigates to `/safety?type=message&id=…`.
- The **Report user** shield in the chat header navigates to `/safety?type=user&id=…`.
All three land on this Safety Center, where you then enter the target's user id in the form and pick a report category.

**Test steps:**
1. Open `/safety` → the three stat cards read 0/0/0.
2. Enter target user id `2`, type `Report`, category `Harassment`, details *"Felt uncomfortable during conversation."* → **Submit report** → a green notice "Report submitted." and a new row appears under **My reports & blocks** with an `OPEN` badge.
3. Switch type to `Block`, enter the same user id → **Block user** → notice "User blocked." and the row shows as `Blocked user #2`.
4. The **Open / pending** stat increments and the trust team can later resolve it (status turns `RESOLVED`).

---

## 3.11 Subscription / Plans — `/subscription`

The subscription decides how far you can go on the platform. Tagline on the page: *"The door opens with a plan, your status defines the room"* — plans are covered by your **Road Wallet (RWF)**.

### Four tiers (30-day plans)

| Tier | Price | What you get |
|------|-------|--------------|
| **FREE** | 0 RWF | Basic matching, **10 likes / day**, standard events, 1 purchased Boost/week |
| **PLUS** | 15,000 RWF | **Unlimited daily likes**, wallet-covered, premium card catalogue, 2 purchased Boosts/week, priority visibility (badged "Most popular") |
| **GOLD** | 40,000 RWF | Everything in Plus + 4 purchased Boosts/week, **Generous & Wealth badges** |
| **PLATINUM** | 90,000 RWF | Everything in Gold + **unlimited purchased Boosts** + **highest priority visibility** |

### The header "status" strip
Shows your live situation at a glance:
- **Wallet** balance (e.g. `₣2,500`)
- **Road Status** (earned from Road Points — shown as e.g. `Standard status`)
- **Purchased boosts** allowance per week (`1 purchased boost/wk`, … or `unlimited`)

### "Your current access" matrix
A 12-row matrix that switches on/off per feature, e.g.: Basic matching, Unlimited likes (no daily cap), Daily like limit (`N likes / day`), Message verified members first, Road Card gifting, Premium collectible cards, Rewinds on Discover, Passport / travel mode, Pictures & video gallery, Premium event access, VIP experiences, Generous & Wealth badges.

Credits note at the bottom: *"Purchases are paid from your Road Wallet in RWF. Invite quality members to earn points toward higher Road Status."*

**Test steps:** Open `/subscription` → the header shows your wallet, road status and boosts → your card is marked "Current FREE plan" → click **Choose PLUS** (15,000 RWF) → a success banner "Subscribed to PLUS." appears and the cards now mark PLUS as current; the daily-like limit in the access matrix disappears (Unlimited).

---

## 3.12 Settings — `/settings`

Tagline: *"Profile, privacy and appearance from one place."* The page is a stacked list of cards:

| Card | What it does |
|------|--------------|
| **Account** | Shows your avatar, display name, email, membership line, and an **Edit profile** link that jumps to `/profile` |
| **Appearance** | **Dark / Light** theme buttons (preference saved automatically) + **Language** selector for the UI (`UILanguageSelector`) |
| **Privacy** | Rows of toggles (e.g. who can find you / contact you / see your online status) — saves to `/privacy` with a "Saved" indicator |
| **Security & verification** | **Email address** row — shows `Verified` or a **Verify now** link to `/verify-email`; **Phone number** row — shows the number or *"Not added yet"* with a **Verify now** link to `/verify-phone` |
| **Trust Score explanation** | A panel explaining how trust is computed (used by verification and provider rewards) |
| **Safety center** | An **Open safety center** button → `/safety` |
| **Log out** | A red **Log out** button that signs you out and returns to `/login` |

---

## 3.13 Setup Wizard — `/setup` (first-time onboarding)

New Individual users who registered but haven't completed their profile land in a **6-step wizard** (with a draft autosave). Each step must be completed to proceed:

| Step | Fields / actions | Notes |
|------|------------------|-------|
| **1. Add your photos** | Upload **two** photos — one profile photo + one background photo | Subtitle: *"Two simple photos, AI-checked, so people meet the real you."* |
| **2. Personal information** | Bio, gender (default `FEMALE`), country, city, dob and other basic details | Used for matching and the **age gate** |
| **3. Interests & intentions** | Pick interests + relationship intentions from curated lists | Feeds the compatibility score (interests 15 pts) |
| **4. Preferences** | Geographic scope, what brings you here, etc. | Feeds compatibility (preferences 20 pts) |
| **5. Languages** | Pick languages you speak | Feeds compatibility (10 pts) |
| **6. Final review & finish** | Summary of all answers → **Complete** | Uploads the two photos (`/me/profile-image`, `/me/background-image`), saves the profile, clears the draft, and marks it done — Discover unlocks |

> Drafts are saved to `localStorage` so leaving mid-way does not lose answers.

---

# 4. PROVIDER PORTAL

The Provider Portal is for **professionals selling real experiences**. After logging in as a provider account, you land on `/provider`.

Navigation (left sidebar):
```
Dashboard        → /provider
Onboarding       → /provider/onboarding
My Listings      → /provider/listings
My Bookings      → /provider/bookings
My Earnings      → /provider/earnings
My Reviews       → /provider/reviews
Experiences      → /provider/experiences
Safety Center    → /provider/safety
```

---

## 4.1 Provider Dashboard — `/provider`

| Feature | What it shows / does |
|---------|----------------------|
| **Welcome band** | "Welcome back", your **Verified / Not verified** badge, your `displayName · providerType` |
| **Profile completeness bar** | Percentage + a checklist of items (e.g. Profile, Categories, Verification, Listing) with green checks; link: *"N step(s) remaining — improve your profile"* |
| **Trust score** | A big number /100 (gradient card) — higher trust = more visibility |
| **Metric cards** | **Live listings** · **Requested** (amber) · **Confirmed** (sky) · **Completed** (green) — each clickable to its page |
| **Verification tier panel** | Shows your current verification tier; buttons to **verify phone** and **verify email** |
| **Upcoming bookings** | List of confirmed upcoming bookings: listing, date/time, guests, client name, status dot |
| **Moderation queue** | How many listings await approval + their titles |

**Test steps (log in as `amara.diallo@example.com`):**
1. The hero shows *"Welcome back"* + **Verified** badge + a Trust score.
2. Completeness bar shows a high %; if any step missing, follow the link to onboarding.
3. Metric cards show live numbers — click "Live listings" → jumps to My Listings.
4. Verification tier panel → click "Verify phone" → an OTP is sent (dev logs it) → enter it → tier upgrades.

---

## 4.2 Provider Onboarding — `/provider/onboarding`

A 3-step wizard:

| Step | Fields | Explanation |
|------|--------|-------------|
| **1. Info** | Account type (**Individual** / **Organization or Agency**), Business name (if org), Country, City, Region, Languages (comma-separated), Bio | Defines who you are |
| **2. Categories** | Checkboxes of the **fixed category set**: Wellness, Massage, Couple Experience, Events, Social Activities, Travel Experiences, Cultural Experiences | At least one is required; these drive where your listings appear |
| **3. Verification** | Upload a verification document | Individuals upload a **Government ID**; Organizations upload a **Business registration document**. Status shows `PENDING` until an admin approves. |

**Sample data for testing (provider):**
```
Account type:   Individual
Country:        Rwanda
City:           Kigali
Region:         Kigali City
Languages:      English, Kinyarwanda, French
Bio:            I organize guided city tours and cultural experiences for visitors.
Categories:     ☑ Travel Experiences   ☑ Cultural Experiences
Verification:   Upload "Government ID" (the demo just records a submission)
```

---

## 4.3 My Listings — `/provider/listings`

Manage the experiences you sell.

| Feature | What it does |
|---------|--------------|
| **New listing** | Opens the create/edit form |
| **Create form fields** | Title, Description, Category (fixed set), Price (+ currency), Duration (minutes), Location name, Tags (comma separated), Virtual/remote checkbox, Image URL |
| **Submit for approval** | Saves the listing with status **PENDING_APPROVAL** until an admin approves it |
| **Listing row** | Title + status badge (`LIVE`/`PENDING`/`REJECTED`/`PAUSED`...), category, price, duration, `open / booked slots`, earned revenue, views; rejection reason shown in red if rejected |
| **Pause / Resume** | Stops/starts taking new bookings instantly |
| **Edit** | Opens the form pre-filled |
| **Availability** | Opens the slot manager (below) |
| **Archive** | Hides the listing permanently |

### Availability / slots manager (inside a listing)

| Feature | What it does |
|---------|--------------|
| **Add single slot** | Pick a date/time → adds a 60-min slot; appears in the slot list |
| **Remove slot** | Deletes an open (unbooked) slot |
| **Booked slots** | Shown as "Booked · {bookingReference}" — cannot be removed |
| **Recurring weekly slots** | Choose weekday, start hours (e.g. `10,14`), duration, weeks ahead → **Generate slots** — creates N slots at once |

**Sample data for a new listing:**
```
Title:          Kigali Heritage Walking Tour
Description:    A 2-hour guided walk through Kigali's history, culture and art.
Category:       Travel Experiences
Price:          25
Currency:       USD
Duration (min): 120
Location:       Kigali City Centre
Tags:           tour, walking, kigali, culture
Virtual:        (off)
Image URL:      https://example.com/kigali-tour.jpg
```

**Recurring slot test:**
```
Day of week:    Monday
Start hours:    9,13
Duration (min): 60
Weeks ahead:    2
→ Click Generate → 4 slots created (2 per week for 2 weeks)
```

---

## 4.4 My Bookings — `/provider/bookings`

| Feature | What it does |
|---------|--------------|
| **Tabs** | All / Requests / Confirmed / Completed / Declined |
| **Booking row** | Listing title + status badge, reference `RD-…`, guests, client name, slot start, price, *you earn X currency*, note, requested time |
| **Confirm** (on REQUESTED) | Accepts the booking → the slot locks to BOOKED; status becomes CONFIRMED |
| **Decline** (on REQUESTED) | Rejects it → status DECLINED |
| **Mark complete** (on CONFIRMED) | Marks it COMPLETED → unlocks the client's ability to review |
| **Simulate request (test)** | A developer tool to create a fake booking request so you can test the flow without a second account |

**Simulate request test:**
```
Listing:   (pick one LIVE listing)
Time slot: (pick an open slot)
Guests:    2
Note:      "Test booking request"
→ Click "Create request" → a REQUESTED booking appears in the Requests tab
```

---

## 4.5 My Earnings — `/provider/earnings`

| Feature | What it shows |
|---------|---------------|
| **Balance** | Your total net earnings |
| **KPI cards** | Total earned, pending, paid out |
| **Transactions table** | Each booking: reference, listing, date, gross amount, platform fee, **net to you**, status |
| **Payout** | Withdraw to your bank/mobile money (demo) |

---

## 4.6 My Reviews — `/provider/reviews`

| Feature | What it does |
|---------|--------------|
| **Average rating** | Star summary across all reviews |
| **Review list** | Each review shows client name (or "Verified client"), rating stars, comment, listing, date |
| **Respond** | You can publicly reply to a review once |
| **Report review** | Flag a review as abusive |

---

## 4.7 Provider Experiences — `/provider/experiences`

A showcase of the experiences you've created (from the Marketplace perspective) — visible to clients. Displays your LIVE listings the way a client would see them in the Marketplace.

---

## 4.8 Provider Safety Center — `/provider/safety`

The same Safefty features available to individuals, applied to provider interactions:
- Report a **client**
- Block a client
- Manage your blocked list
- View your provider verification status

---

# 5. ORGANIZATION PORTAL

The Organization Portal is for **agencies** that operate multiple provider profiles under one umbrella (e.g. "AfroSafari Experiences" managing 3 travel brands). Log in as an org account → land on `/organization`.

Navigation:
```
Overview         → /organization
Profile          → /organization/profile
Managed Profiles → /organization/managed-profiles
Listings         → /organization/listings
Bookings         → /organization/bookings
Earnings         → /organization/earnings
Reviews          → /organization/reviews
Safety           → /organization/safety
Staff            → /organization/staff
Calendar         → /organization/calendar
```

---

## 5.1 Organization Dashboard — `/organization`

| Feature | What it shows |
|---------|---------------|
| **Header** | "Organization Overview — Live analytics across your managed profiles." |
| **KPI cards** | **Managed profiles** · **Live listings** (`Live / total`) · **Bookings** · **Avg rating** · **Net earnings** · **Open safety reports** |
| **Verification tier panel** | Verify org phone/email |
| **Bookings last 7 days** | A bar chart Mon→Sun with per-day counts |
| **Booking funnel** | Requested → Confirmed → Completed progress bars |
| **Footer note** | "Track performance across every managed profile in one place." |

**Test steps (log in as `idrissa.kone@example.com`):**
1. KPI "Managed profiles" = **3** (Atlas Desert Tours, Maghreb Culinary Nights, Sahara Cultural Encounters).
2. Click the bookings KPI → jumps to Organization Bookings → shows bookings from all 3 profiles **combined**.
3. Scroll the 7-day chart → bars appear for days with bookings.

---

## 5.2 Organization Profile / Onboarding — `/organization/profile`

| Field | Explanation | Sample value |
|-------|-------------|--------------|
| Business name | Legal brand name | `AfroSafari Experiences` |
| Business type | e.g. AGENCY | `AGENCY` |
| Country of registration | Where the org is legally registered | `Senegal` |
| Logo URL | (optional) | `https://example.com/logo.png` |
| Description | What the agency does | `East African travel, culture and culinary experiences.` |
| Languages supported | Comma-separated | `English, French, Arabic` |
| Categories (org-wide default) | Checkbox list of fixed categories | `☑ Travel Experiences ☑ Events ☑ Cultural Experiences` |

**Verification block:** Upload **Business registration document + Owner ID + Tax identifier** — `PENDING` until an admin approves. You cannot self-approve.

```
Status banner:  ACTIVE / PENDING VERIFICATION / SUSPENDED / REJECTED
Managed profiles count line: "3 managed profile(s) · Senegal"
```

---

## 5.3 Managed Profiles — `/organization/managed-profiles`

This is where an agency operates its "headless" provider accounts (profiles that have staff managing them but no individual login of their own).

| Feature | What it does |
|---------|--------------|
| **Add managed profile** | Opens a form: Profile display name, login email (optional), business name, type (Individual/Org), Country/City/Region, languages, bio, categories. On save → status **pending admin approval** |
| **Profile row** | Display name + status badge; categories · provider type; mini-stats: **Trust**, **Complete %**, **Live**, **Completed bookings**; assigned staff name |
| **Suspend** | Blocks new bookings for that profile; shows a **Reactivate** button when suspended |

**Sample managed profile to add:**
```
Profile name:  Great Rift Valley Safaris
Email:         (optional)
Business:      AfroSafari Experiences
Type:          Individual
Country:       Rwanda
City:          Musanze
Languages:     English, Kinyarwanda
Bio:           Volcano trekking and nature safaris.
Categories:    ☑ Travel Experiences   ☑ Adventure
```

---

## 5.4 Organization Listings — `/organization/listings`

Like provider listings but **cross-profile**:
- Create a listing and assign it to one of your **managed profiles**.
- See ALL listings from every profile in one place.
- Filter by managed profile.
- Each listing keeps provider-level controls (pause, edit, availability, archive).

---

## 5.5 Organization Bookings — `/organization/bookings`

- Aggregated bookings across **all managed profiles** with a profile filter.
- Same actions: Confirm / Decline / Mark complete.
- A funnel chart (Requested/Confirmed/Completed).

---

## 5.6 Organization Earnings — `/organization/earnings`

- Combined earnings from all managed profiles.
- A table with a **profile** column so you can see per-brand performance.
- Totals: gross, fees, net.

---

## 5.7 Organization Reviews — `/organization/reviews`

- All reviews received across the roster, each showing which profile it belongs to.
- Reply / report per review.

---

## 5.8 Organization Safety — `/organization/safety`

- Report a client, block a client, view open safety reports across profiles.
- **Open reports** KPI on the dashboard reflects this.

---

## 5.9 Organization Staff — `/organization/staff`

| Feature | What it does |
|---------|--------------|
| **Add staff** | Invite someone to help manage profiles |
| **Roles** | `Owner` / `Manager` (full roster) vs `Staff` (scoped) |
| **Assign scope** | A Staff member can be limited to **one or more** managed profiles |
| **Scope enforcement** | A scoped staff member is **rejected (403)** for any profile outside their scope |

**Test with seeded accounts:**
- `idrissa.kone@example.com` (Owner) → sees all 3 profiles.
- `zoe.barrett@example.com` (Manager) → sees all 3 profiles.
- `karim.benali@example.com` (Staff, scoped to Atlas Desert Tours only) → sees ONLY "Atlas Desert Tours"; any attempt to access the others returns 403.

---

## 5.10 Organization Availability / Calendar — `/organization/calendar`

A **consolidated calendar** of availability across all managed profiles, filterable per profile — so the agency can plan staff/resource coverage at a glance.

---

# 6. SUPERADMIN PORTAL

The SuperAdmin Portal is the control room for running the entire platform. Log in as `admin@gmail.com` / `Admin@12345` → land on `/admin/dashboard`.

Navigation:
```
Dashboard         → /admin/dashboard
Users             → /admin/users
User detail       → /admin/users/:id
System Settings   → /admin/settings
Subscriptions     → /admin/subscriptions
```

---

## 6.1 Admin Dashboard

- **Platform KPIs:** total users, active users, pending verifications, open reports, live listings, total bookings, total revenue.
- **User growth chart** (over time).
- **User distribution by country**.
- **Recent security events**.

**Sample admin dashboard test data:**
```
Total users:          2,431
Active today:         412
Pending verification: 5
Open reports:         3
Live listings:        47
Total bookings:       128
Total revenue (₣):    4,850,000
```

---

## 6.2 Users Management — `/admin/users`

A powerful account manager with a data table.

| Feature | What it does |
|---------|--------------|
| **Search** | Live search by name or email |
| **Filters panel** | Account type (**Individual/Provider/Organization**), Status (**Active/Pending/Suspended/Banned**), Country (with flags), **Subscription tier** (Free/Plus/Premium) |
| **Columns** | User (avatar + name + email), Country, Type, Tier, Verified (✓/✗), Status, Joined date, Last active |
| **Row checkbox + select all** | Enables **bulk actions** |
| **Bulk actions** | **Suspend (N)** · **Verify (N)** — with a confirmation modal |
| **Row click** | Opens the **User Detail** page |
| **Refresh** | Reloads the table |
| **Moderate (from detail)** | Warn / Suspend (duration days applies to Suspend) / Ban / Reinstate — each requires a **reason** and is recorded in the audit trail |

**Test steps:**
1. Search `camille` → only Camille Laurent shows.
2. Set filter Type=Provider → table narrows to providers.
3. Check the checkbox on a suspended provider → click **Verify (1)** → confirm → a toast says "Bulk VERIFY applied to 1 users".
4. Click a user row → go to User Detail.

---

## 6.3 User Detail — `/admin/users/:id`

The deep-dive on any single account, with **6 tabs**:

| Tab | What it shows |
|-----|---------------|
| **Profile** | Bio, email, phone (masked if protected), location, DOB, gender, marital status, profession, joined, last active, languages. Header shows account type, verification level, subscription, role, status badges, and two buttons: **Verify** and **Moderate**. |
| **Activity Log** | Chronological actions on this account (login, profile update, listing created...) with status and timestamps. |
| **Admin Notes** | Private internal notes from the moderation team — not visible to the user. |
| **Audit Trail** | **Immutable record** of every admin action on this account (warn/suspend/ban/verify...) with before/after state. |
| **Connections** | Every connection this user has, with the other party's name/email and status. |
| **Subscriptions** | Their plan history: tier, start/end dates, status. |

**Test steps:**
1. Open `amara.diallo@example.com` (provider) → Profile tab shows her agency info.
2. Click **Moderate** → select **WARN** → reason *"Demo warning"* → Apply → a WARN audit entry appears under Audit Trail.
3. Click the **Verify** modal → **Approve** → the user's verified status flips to green.
4. Add an Admin Note *"Reviewed during demo"* → appears under Admin Notes.

---

## 6.4 System Settings — `/admin/settings`

Six sub-tabs + right-hand panels:

| Sub-tab | What you can configure | Test data |
|---------|------------------------|-----------|
| **General Settings** | Site name, support email, default country, time-zone; **rate limits** (login/min, intros/day, API/min); **upload policy** (max MB, allowed file types); **Age gate** toggle + min age | Site name `ROAD.rw`, Support `support@road.rw`, Login limit `10`, Intro limit `10`, API limit `300`, Max upload `10`, files `jpg,png,webp`, age gate ON + 18 |
| **Moderation Rules** | Reports before auto-suspend (3), auto-flag keywords (`scam, fraud, nsfw`), review queue threshold | |
| **Email Templates** | List of templates: Welcome, Email Verification, New Introduction, Subscription Renewal, Safety Action — each with status Active/Draft | |
| **Payment Settings** | Payment methods: Card (Stripe), Mobile Money (VideoPay), Bank Transfer — each on/off | Card ON, Mobile Money ON, Bank OFF |
| **Notification Settings** | Channel matrix (In-App, Email, Push, SMS) per event (Introduction Received, Connection Accepted, New Match, Subscription Renewal, Safety Alert) | |
| **Integrations** | Add/remove external providers (Stripe, SendGrid, Twilio…) with encrypted config; active/inactive status | Add: `SendGrid`, encrypted config `****`, active |

**Right-hand panels:**
- **System Status card**: "All Systems Operational", system version, active admins, last backup.
- **Security Events feed**: live log of `FAILED_LOGIN`, `SUSPICIOUS_IP`, etc. with IP + details.
- **Feature Flags panel** (also on General/Moderation): toggle platform features on/off.

**Test steps:**
1. Toggle **Age Gate** ON with 18 → click **Save Changes** → a success toast appears.
2. In **Integrations** → Add → provider `Stripe`, encrypted config `****sk_test****`, active → Save → it appears in the list → delete it → confirm → removed.
3. Open **Feature Flags** → flip one flag → toast confirms "enabled/disabled".

---

## 6.5 Subscriptions — `/admin/subscriptions`

Administration of the subscription catalogue and subscriber assignments.

| Feature | What it does |
|---------|--------------|
| **KPI cards** | Active subscribers per tier (e.g. **Plus Active 12** · **Premium Active 8**) |
| **Plan cards** | One card per plan — name, price, feature list, subscriber count, active/inactive badge, and an **Edit** action |
| **Edit plan** | Opens a modal to change the plan's **name**, **price**, **feature flags** (JSON) and **active** status — saved via `PUT /admin/subscriptions/plans/:id` |
| **Subscribers table** | Each member with their assigned plan and status |
| **Manual override** | **Assign plan** to any user (e.g. to fix a support issue) — requires choosing a plan **and a reason** before saving |

**Test steps:** Scroll the plan cards → click **Edit** on a plan → change the price → **Save** → toast "Plan updated". Then open a member's row → **Assign plan** to a higher tier with reason "support override" → the member's plan badge updates.

---

# 7. END-TO-END TEST WALKTHROUGH

A complete demo script that touches every role in one session (use two browsers/incognito windows):

### Phase 1 — Guest (Landing)
1. Open the homepage → see hero, trust strip, possibilities, "Why ROAD.rw".
2. Click footer links: About, How it works, Features, Safety Center, Experiences, Community.
3. Click **Get Started** → registration page.

### Phase 2 — Register + verify
4. Fill register form with: username `kevine.test`, email `kevine.test@example.com`, password `Test@12345` → Create account.
5. Land on `/verify-email` → enter the dev OTP → verified.

### Phase 3 — Individual journey
6. Complete the 6-step setup wizard (photo, info, interests, intentions, languages, finish).
7. Open **Discover** → see matches with compatibility rings → click "Why this match".
8. Send an introduction to a seeded user → appears as "Awaiting reply".
9. Open **Moments** → post a moment → react 👍 → comment.
10. Open **Marketplace** → redeem an experience → voucher issued.
11. Log in as `camille.laurent@example.com` in a second window → accept the introduction in **Connections** → chat + voice call with the first user.

### Phase 4 — Provider journey
12. Log in as `amara.diallo@example.com` (provider) → dashboard shows trust score + metrics.
13. Open **My Listings** → create `Kigali Heritage Walking Tour` listing → appears PENDING.
14. Add availability: generate recurring slots for Monday/Tuesday.
15. In **My Bookings** → use "Simulate request" → a REQUESTED booking appears → **Confirm** → **Mark complete**.
16. Check **My Earnings** → the completed booking's net earnings appear.
17. Check **My Reviews** (the seeded client already reviewed → reply).

### Phase 5 — Organization journey
18. Log in as `idrissa.kone@example.com` → dashboard shows 3 managed profiles.
19. Open **Managed Profiles** → see all 3 profiles with trust/completeness stats.
20. Open **Organization Bookings** → all bookings across profiles.
21. Log in as `karim.benali@example.com` (scoped staff) → confirm he ONLY sees Atlas Desert Tours.

### Phase 6 — SuperAdmin journey
22. Log in as `admin@gmail.com` → dashboard KPIs load.
23. Open **Users** → search/filter → open a user → Moderate (WARN) → check Audit Trail.
24. Open **System Settings** → toggle age gate → save → add an integration → toggle a feature flag.
25. Open **Subscriptions** → verify tiers and a user's history.

### Phase 7 — Wrap-up
26. Log out everywhere → verify sessions cleared.
27. Repeat login with each role email → each lands in the correct portal.

---

## APPENDIX — Master Credentials Cheat-Sheet

| Role | Email | Password |
|------|-------|----------|
| Individual (fresh) | `kevine.test@example.com` | `Test@12345` |
| Individual (seeded client) | `camille.laurent@example.com` | `SeedPass123!` |
| Provider (verified) | `amara.diallo@example.com` | `Password123!` |
| Provider (pending) | `lena.fischer@example.com` | `Password123!` |
| Provider (suspended demo) | `omar.salim@example.com` | `Password123!` |
| Org owner | `idrissa.kone@example.com` | `Password123!` |
| Org manager | `zoe.barrett@example.com` | `Password123!` |
| Org scoped staff | `karim.benali@example.com` | `Password123!` |
| SuperAdmin | `admin@gmail.com` | `Admin@12345` |

---

*End of presentation document.*