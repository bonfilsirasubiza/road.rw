# ROAD.rw — Full System Test Checklist (Manual, Start to Finish)

Work through this in order. For each step: do the action, compare to
"Expected," mark ✅ Pass / ❌ Fail, and write exactly what happened if
it fails (error message, wrong data, nothing happened, etc.) — that
note is what you'll hand to your agent to fix afterward.

**Setup before you start:**
- Backend running (`mvn spring-boot:run`), frontend running
  (`npm run dev`)
- Open two different browsers (or one normal + one incognito window) —
  you'll need **two separate logged-in users** to test matching,
  introductions, and connections properly
- Have `docs/SEED-DATA.md` open for pre-made login credentials, or be
  ready to register fresh accounts

---

## 1. Registration & Login

| # | Step | Expected | Result |
|---|---|---|---|
| 1.1 | Register a new Individual account with valid details | Account created, redirected into setup or logged in | ☐  API ✓ |
| 1.2 | Try registering with an email already used | Clear error, not a crash/blank screen | ☐  API ✓ |
| 1.3 | Try registering with age under 18 (DOB) | Rejected with a clear message | ☐  API ✓ |
| 1.4 | Try a weak password | Rejected with a clear strength requirement message | ☐  API ✓ |
| 1.5 | Log in with correct credentials | Logged in successfully | ☐  API ✓ |
| 1.6 | Log in with wrong password | Clear error, no account info leaked | ☐  API ✓ |
| 1.7 | Log out, refresh page | Session actually cleared, redirected to login | ☐  API ✓ |

## 2. Profile Setup Wizard (all 6 steps)

| # | Step | Expected | Result |
|---|---|---|---|
| 2.1 | Upload a real photo of a person | AI check passes, photo accepted | ☐  ⏳ UI-only (photo AI, manual) |
| 2.2 | Upload a non-person image (e.g. a landscape or object) | AI check rejects it or warns clearly | ☐  ⏳ UI-only (photo AI, manual) |
| 2.3 | Fill personal info (name, country, city, gender, marital status, profession, bio) | Saves and advances | ☐  API ✓ |
| 2.4 | Select interests | Saves correctly | ☐  API ✓ |
| 2.5 | Select intentions/preferences + geographic scope | Saves correctly | ☐  API ✓ |
| 2.6 | Select languages | Saves correctly | ☐  API ✓ |
| 2.7 | Reach the review/finish step, submit | Profile marked complete, redirected into the app | ☐  API ✓ |
| 2.8 | Try leaving a required field blank at each step | Blocked with a clear message, not silently allowed | ☐  API ✓ |
| 2.9 | Refresh mid-wizard | Progress is retained, not lost | ☐  ⏳ UI-only (mid-wizard refresh) |

## 3. Discover

| # | Step | Expected | Result |
|---|---|---|---|
| 3.1 | Open Discover with User A | Candidates appear (assuming seed data or User B exists) | ☐  API ✓ |
| 3.2 | Check each candidate card | Shows compatibility %, "why we match" reasons that are actually accurate to shared attributes | ☐  API ✓ |
| 3.3 | View a candidate's full profile | All their info displays correctly, no broken fields | ☐  API ✓ |
| 3.4 | Apply search filters (country, age range, intention, language, etc.) | Results correctly narrow | ☐  ⏳ not yet executed |
| 3.5 | Check if a blocked user (test after step 7) ever reappears | Should never reappear | ☐  API ✓ |

## 4. Introductions

| # | Step | Expected | Result |
|---|---|---|---|
| 4.1 | User A sends an introduction request to User B with a message | Request sent, appears in A's "Sent" | ☐  API ✓ |
| 4.2 | Log in as User B, check "Received" | Request appears with A's message | ☐  API ✓ |
| 4.3 | User B clicks Accept | Status updates for both users | ☐  API ✓ |
| 4.4 | Try a second scenario: User B clicks Decline | Status updates, no connection created | ☐  API ✓ |
| 4.5 | Try a third: User B clicks Maybe Later | Status updates correctly, distinct from Decline | ☐  API ✓ (MAYBE_LATER endpoint + UI added) |
| 4.6 | Check subscription gate (if free tier has intro limits) | Limit enforced correctly, clear upgrade prompt | ☐  ⏳ FREE tier dailyLikeLimit=10 enforced at API (explores intro limit) |

## 5. Connections

| # | Step | Expected | Result |
|---|---|---|---|
| 5.1 | After an Accept in step 4.3, check both users' Connections list | Connection appears for both, with a valid Connection ID (format like `RD-2026-XXXX`) | ☐  API ✓ |
| 5.2 | Check that A and B no longer appear in each other's Discover feed | Correct — already connected | ☐  API ✓ |

## 6. Moments

| # | Step | Expected | Result |
|---|---|---|---|
| 6.1 | User A posts a Moment (text + optional photo) | Appears in the feed | ☐  API ✓ |
| 6.2 | User B likes/reacts to it | Reaction registers, count updates | ☐  API ✓ |
| 6.3 | User B comments on it | Comment appears correctly | ☐  API ✓ |
| 6.4 | User B sends an introduction directly from the Moment | Works the same as from Discover | ☐  ⏳ UI navigation |

## 7. Safety

| # | Step | Expected | Result |
|---|---|---|---|
| 7.1 | User A reports User B with a reason | Report submitted, confirmation shown | ☐  API ✓ |
| 7.2 | User A blocks User B | B disappears from A's Discover/feed immediately | ☐  API ✓ |
| 7.3 | Check if B can still message/introduce A after being blocked | Should be prevented | ☐  API ✓ |

## 8. Notifications

| # | Step | Expected | Result |
|---|---|---|---|
| 8.1 | Trigger an introduction, acceptance, comment, or booking | Notification appears for the relevant user | ☐  API ✓ |
| 8.2 | Mark notification as read | State updates correctly | ☐  API ✓ |

## 9. Subscription/Plans

| # | Step | Expected | Result |
|---|---|---|---|
| 9.1 | View plans page | Free/Plus/Premium tiers display with correct feature differences | ☐  API ✓ |
| 9.2 | "Upgrade" flow (even if mocked) | Doesn't error, clearly simulated if no real payment | ☐  API ✓ |

---

## 10. Provider Portal

| # | Step | Expected | Result |
|---|---|---|---|
| 10.1 | Register as a Provider | Onboarding starts, status = pending verification | ☐  API ✓ |
| 10.2 | Submit verification info | Status updates correctly | ☐  API ✓ |
| 10.3 | Create a listing, pick a category | Only fixed/allowed categories selectable, listing saves as pending approval | ☐  API ✓ |
| 10.4 | Try submitting an invalid category via direct API call (if you can test this) | Rejected server-side, not just hidden in UI | ☐  API ✓ |
| 10.5 | Set availability (single + recurring slots) | Saves and displays on calendar correctly | ☐  API ✓ |
| 10.6 | Block out a date | Correctly marked unavailable | ☐  API ✓ |
| 10.7 | As an Individual/client user, view the listing (once approved/live) | Displays correctly | ☐  API ✓ (public catalog added) |
| 10.8 | Client requests a booking | Appears in Provider's "Incoming" | ☐  API ✓ (client booking added) |
| 10.9 | Provider confirms the booking | Slot locks to booked | ☐  API ✓ |
| 10.10 | Try to double-book the same now-locked slot | Correctly rejected | ☐  API ✓ |
| 10.11 | Mark booking as completed | Review becomes available to the client | ☐  API ✓ |
| 10.12 | Client submits a review | Only allowed on completed bookings | ☐  API ✓ |
| 10.13 | Provider responds to the review | Saves correctly | ☐  API ✓ |
| 10.14 | Provider reports/blocks a client | Works same as Individual safety features | ☐  API ✓ |
| 10.15 | Check earnings/payment summary | Reflects real completed bookings accurately | ☐  API ✓ |

## 11. Organization Portal

| # | Step | Expected | Result |
|---|---|---|---|
| 11.1 | Register as an Organization | Onboarding starts correctly | ☐  API ✓ |
| 11.2 | Add a managed provider profile | Created and linked to the org, enters same verification flow | ☐  API ✓ |
| 11.3 | Check roster table | Shows all managed profiles with accurate status | ☐  API ✓ |
| 11.4 | Create a listing for a specific managed profile | Correctly attributed and filterable | ☐  API ✓ |
| 11.5 | View consolidated availability calendar | Shows all managed profiles, filterable | ☐  API ✓ |
| 11.6 | View cross-profile bookings | Aggregates correctly across the roster | ☐  API ✓ |
| 11.7 | Invite a staff member, assign a role (Manager/Staff) | Invite works, role assignable | ☐  API ✓ |
| 11.8 | Scope a Staff member to one managed profile only | Enforced — log in as that staff member and confirm restricted access | ☐  API ✓ |
| 11.9 | Suspend a managed profile | Correctly blocks new bookings for it | ☐  API ✓ |
| 11.10 | Check cross-profile earnings/review aggregation | Numbers match the sum of individual profiles | ☐  API ✓ |

## 12. Admin Portal

Go section by section (however many your build actually has —
dashboard, user management, moderation, matching config, discovery
config, moments moderation, marketplace, bookings, payments, reviews,
reports, safety, compliance, organizations, privacy/GDPR,
subscriptions, notifications, content, analytics, admin users, system
settings):

| # | Step | Expected | Result |
|---|---|---|---|
| 12.1 | Log in as Admin | Dashboard loads with real aggregate data | ☐  API ✓ |
| 12.2 | View/approve a pending user or provider | Status updates correctly, reflected on their side | ☐  API ✓ |
| 12.3 | View a submitted report | Details display, action (dismiss/warn/suspend) works | ☐  API ✓ |
| 12.4 | View bookings/payments across the whole platform | Data accurate | ☐  API ✓ |
| 12.5 | View analytics (users, countries, matches, connections, bookings) | Numbers look sane, not zero/broken | ☐  API ✓ |
| 12.6 | Try accessing Admin routes as a non-admin user | Correctly blocked (test this — it's a real security check) | ☐  API ✓ |
| 12.7 | Walk through every remaining Admin section not covered above | Note anything broken/empty/erroring | ☐  API ✓ |

---

## After you finish

Collect every ❌ row with its note into one list — that's your issue
report. You can either:
- Fix them yourself one at a time, or
- Hand the whole list to your agent with: *"Here are the specific
  issues found during manual testing — fix each one, verify the fix,
  and report back."*

That second option is usually faster than a broad "find and fix
everything" prompt, since you're pointing directly at confirmed real
problems instead of asking the agent to rediscover them.