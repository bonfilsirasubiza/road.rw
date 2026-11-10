# ROAD.rw — MASTER DEVELOPMENT PROMPT
## Profile Management Enhancements, Introductions, Connections Chat, Moments, Settings, Safety & Privacy

You are continuing development of the existing **ROAD.rw** application.

The previous development phases established:

* Authentication
* Individual account registration
* Profile completion
* Profile Management
* Interests
* Languages
* Preferences
* Compatibility-based Discover
* Introduction workflow
* One-active-connection rule

Now implement the following major enhancements.

---

## IMPORTANT — BEFORE CODING

Do NOT immediately start rewriting code.

First inspect the existing ROAD.rw codebase and understand:

### Frontend

* React architecture
* Routing
* Components
* State management
* Existing Profile pages
* Discover page
* Introduction pages
* Connections pages
* Navigation
* Existing UI components
* Existing notification system
* Existing upload components

### Backend

* Spring Boot architecture
* Controllers
* Services
* Repositories
* DTOs
* Entities
* Security/authentication
* Existing Subscription implementation
* Existing Profile implementation
* Existing Connection/Introduction implementation
* Existing file-storage implementation

### Database

Inspect:

* Users
* Profiles
* Countries
* Cities
* Interests
* Languages
* Preferences
* Introductions
* Connections
* Subscriptions
* Notifications

Reuse existing architecture whenever possible.

**Do not create duplicate entities, APIs, tables, or components if equivalent functionality already exists.**

---

## PART 1 — PROFILE MANAGEMENT

### PERSONAL INFORMATION

Improve the existing Personal Information section.

### 1. CITY/TOWN MANAGEMENT

The current City field must be redesigned.

**Requirement**

The system must contain seeded cities/towns associated with countries.

Each country should have at least **20+ seeded cities/towns**.

The seed data should cover the countries already supported by ROAD.rw.

Do not create only 20 cities globally.

The requirement is:

```text
Country
   ↓
At least 20 cities/towns for that country
```

Example:

```text
Rwanda
 ├── Kigali
 ├── Huye
 ├── Muhanga
 ├── Musanze
 ├── Rubavu
 ├── Rusizi
 ├── Nyagatare
 ├── Rwamagana
 ├── Kayonza
 ├── Ngoma
 ├── Kirehe
 ├── Bugesera
 ├── Gicumbi
 ├── Karongi
 ├── Nyamagabe
 ├── Nyanza
 ├── Gisagara
 ├── Ruhango
 ├── Burera
 └── + other towns
```

Use accurate geographic relationships rather than randomly assigning towns to countries.

### 2. COUNTRY → CITY DEPENDENCY

City selection must depend on the selected country.

Example:

```text
Country = Rwanda
        ↓
City field
        ↓
Only Rwanda cities/towns appear
```

If:

```text
Country = Kenya
```

then:

```text
City field
        ↓
Only Kenyan cities/towns
```

Do NOT display cities from every country at once.

### 3. CITY SEARCH

The City field should support search.

Example:

```text
City

┌───────────────────────────────┐
│ 🔍 Search city/town...       │
└───────────────────────────────┘

Kigali
Kigali
Kigali Province...
```

Search results must be restricted to the currently selected country.

### 4. + NEW CITY/TOWN

At the bottom of the city-selection interface provide:

```text
+ New City/Town
```

When clicked, open a modal.

Example:

```text
┌────────────────────────────────────┐
│       Add New City/Town            │
│                                    │
│ City/Town Name                     │
│ ┌────────────────────────────────┐ │
│ │ Enter city/town...             │ │
│ └────────────────────────────────┘ │
│                                    │
│ [ Cancel ]             [ Create ]  │
└────────────────────────────────────┘
```

The new city must automatically belong to the currently selected country.

Example:

```text
Country = Rwanda
+
New City = Example Town
        ↓
Rwanda → Example Town
```

### 5. CUSTOM CITY VALIDATION

When creating a new city/town:

* Name cannot be empty.
* Trim unnecessary whitespace.
* Prevent obvious duplicates.
* Associate the city with the selected country.
* Persist it in the database.
* Make it immediately selectable.

Backend validation is required.

Do not rely only on frontend validation.

### 6. PHONE NUMBER MANAGEMENT

Redesign the Phone Number field.

The system must contain country calling codes for supported countries.

The phone input should automatically work with the selected country.

Example:

```text
Country:
🇷🇼 Rwanda (+250)

Phone Number:
+250 78976789
```

If the user changes country:

```text
🇰🇪 Kenya (+254)
```

the phone input should use:

```text
+254 ...
```

### 7. PHONE COUNTRY CODE SELECTOR

The phone component should provide:

* Country flag
* Country name
* Country calling code
* Searchable country list
* Automatic country-code association

Example:

```text
┌─────────────────────────────────────┐
│ 🇷🇼 Rwanda              +250        │
└─────────────────────────────────────┘

Phone:
┌─────────────────────────────────────┐
│ +250 78976789                      │
└─────────────────────────────────────┘
```

The user should not need to manually type the international dialing code.

### 8. PHONE FORMAT VALIDATION

Phone numbers must be validated according to the selected country.

For Rwanda, for example:

```text
+250 78976789
```

must follow the appropriate Rwandan numbering rules.

Other countries must be validated according to their own numbering formats.

Do NOT implement one generic regex for every country.

Use a reliable international phone-number validation approach/library where appropriate.

Store phone numbers in a normalized international format in the database.

For example:

```text
+25078976789
```

while displaying a user-friendly formatted version:

```text
+250 789 767 89
```

where appropriate.

### 9. COUNTRY AND PHONE CONSISTENCY

The selected profile country and phone country should be handled carefully.

The system should not silently associate a phone number with the wrong country.

If the user selects:

```text
Rwanda
```

the default phone country should become:

```text
Rwanda (+250)
```

The user may be allowed to select another phone country if the product's rules permit international phone numbers.

Do not overwrite the profile country simply because the phone country changes.

These are separate concepts.

---

## PART 2 — INTRODUCTIONS

Create/improve a dedicated Introductions page.

The page must clearly separate:

1. Sent Introductions
2. Received Introductions

Use a tabular layout.

### 10. INTRODUCTIONS PAGE

The page should contain tabs:

```text
Introductions

[ Sent Intro ]   [ Received Intro ]
```

### 11. SENT INTRODUCTIONS TABLE

The Sent tab should display introductions sent by the current user.

Example:

```text
Sent Introductions

┌────────────┬──────────────┬───────────┬──────────────┐
│ Recipient  │ Date         │ Status    │ Action       │
├────────────┼──────────────┼───────────┼──────────────┤
│ Person B   │ Sep 2, 2026  │ Pending   │ Cancel       │
│ Person C   │ Sep 1, 2026  │ Accepted  │ View         │
│ Person D   │ Aug 30, 2026 │ Rejected  │ Delete       │
└────────────┴──────────────┴───────────┴──────────────┘
```

Display appropriate information without exposing private information.

### 12. SENT INTRODUCTION ACTIONS

Depending on status:

**Pending**

Allow:

```text
Cancel
```

**Rejected/Cancelled**

Allow:

```text
Delete
```

if deletion is only removing the historical record from the user's UI/history and does not violate audit/business requirements.

Do not physically destroy records if the system requires historical/audit information.

Prefer soft deletion where appropriate.

### 13. RECEIVED INTRODUCTIONS TABLE

The Received tab should display introductions received by the current user.

Example:

```text
Received Introductions

┌────────────┬──────────────┬───────────┬──────────────────┐
│ Sender     │ Date         │ Status    │ Action           │
├────────────┼──────────────┼───────────┼──────────────────┤
│ Person A   │ Sep 2, 2026  │ Pending   │ Accept / Reject  │
│ Person C   │ Sep 1, 2026  │ Rejected  │ Delete           │
└────────────┴──────────────┴───────────┴──────────────────┘
```

### 14. RECEIVED INTRODUCTION ACTIONS

For a pending introduction:

```text
[ Accept ] [ Reject ]
```

If accepted:

```text
Accepted
```

and the Connection must be created.

If rejected:

```text
Rejected
```

No connection should be created.

### 15. ONE ACTIVE CONNECTION RULE

Preserve the ROAD.rw rule:

**One individual may have only ONE active connection.**

This must be enforced by the backend and database/business logic.

### 16. INTRODUCTION ACCEPTANCE

Before accepting:

Check:

1. Request still exists.
2. Request is still Pending.
3. Current user has no active connection.
4. Sender has no active connection.
5. Request has not already been cancelled.
6. Both accounts remain eligible.

If all conditions pass:

```text
Pending
   ↓
Accepted
   ↓
Connection Created
```

### 17. AUTOMATIC CANCELLATION

If a user has multiple pending introductions:

```text
A → B Pending
A → C Pending
A → D Pending
```

and B accepts:

```text
A ↔ B Active
```

then:

```text
A → C Cancelled
A → D Cancelled
```

The cancelled requests must no longer be accepted.

This must happen transactionally.

---

## PART 3 — CONNECTIONS CHAT

Now implement a complete communication system inside Connections.

### 18. CONNECTION CHAT

Only users who have an active accepted connection may communicate.

Example:

```text
A ↔ B
Connection = ACTIVE
        ↓
Chat enabled
```

Before acceptance:

```text
A → B
Pending
        ↓
Chat NOT available
```

### 19. CHAT INTERFACE

Inside:

```text
Connections
```

provide a conversation interface.

Example:

```text
┌──────────────────────────────────────────┐
│ Connected with: Person B                 │
├──────────────────────────────────────────┤
│                                          │
│ Person B: Hello!                         │
│                                          │
│ You: Hi, nice to connect with you.       │
│                                          │
│ Person B: How are you?                   │
│                                          │
├──────────────────────────────────────────┤
│ 📎  Type a message...          [Send]    │
└──────────────────────────────────────────┘
```

### 20. MESSAGING FEATURES

Implement:

* Send text messages
* Receive messages
* Message timestamps
* Message delivery state where appropriate
* Message ordering
* Conversation history
* Loading state
* Empty conversation state
* Error handling

The chat should feel like a real messaging system rather than a static message form.

### 21. REAL-TIME CHAT

If the existing architecture allows it, implement real-time messaging using an appropriate technology such as:

```text
WebSocket
STOMP
Server-Sent Events
```

Use the technology that best fits the existing Spring Boot architecture.

The preferred experience is:

```text
User A sends message
        ↓
Backend
        ↓
User B receives message without refreshing
```

Do not require manual page refreshes to see new messages.

### 22. FILE SHARING

Connected users must be able to send files.

Supported types should include:

**Images**

* JPG/JPEG
* PNG
* WebP
* Other safe image formats

**Videos**

* MP4
* WebM
* Other supported safe formats

**Music/Audio**

* MP3
* WAV
* Other supported audio formats

**Documents**

* PDF
* DOC/DOCX
* XLS/XLSX
* PPT/PPTX
* TXT
* Other appropriate document formats

### 23. FILE UPLOAD UI

Provide an attachment button:

```text
📎
```

or:

```text
+
```

When clicked:

```text
Photo
Video
Audio
Document
```

can be selected.

### 24. FILE SECURITY

Do not blindly accept arbitrary files.

Validate:

* MIME type
* File extension
* File size
* Storage path
* Filename
* User authorization

Prevent dangerous file uploads.

Never trust the MIME type supplied only by the browser.

Apply backend validation.

### 25. FILE SIZE LIMITS

Define reasonable maximum file sizes by category.

For example:

```text
Images     → configurable limit
Videos     → configurable larger limit
Audio      → configurable limit
Documents  → configurable limit
```

Do not hard-code unreasonable limits throughout the code.

Centralize configuration.

### 26. MEDIA STORAGE

Inspect the existing project to determine whether it already has:

* Local storage
* Cloud storage
* Object storage

Reuse the existing solution where appropriate.

Do not store large binary files directly inside normal database tables unless the existing architecture specifically requires it.

Prefer storing:

```text
File metadata
+
Secure file reference
```

in the database.

### 27. CHAT AUTHORIZATION

Every message/file operation must verify:

```text
Authenticated User
        +
Active Connection exists
        ↓
Allowed
```

If no active connection exists:

```text
403 Forbidden
```

or an appropriate application-level error.

Never trust a frontend-supplied connection ID alone.

---

## PART 4 — MOMENTS

Introduce a new major navigation feature:

**Moments**

### 28. MOMENTS PURPOSE

Moments allow individuals to share posts/content with controlled visibility.

A Moment may contain appropriate supported content such as:

* Text
* Image
* Video

Design the model so additional content types can be added later.

### 29. MOMENT CREATION

The user should be able to create a Moment.

Example:

```text
Create Moment

┌────────────────────────────────────┐
│ What's happening?                  │
│                                    │
│ Write something...                 │
│                                    │
└────────────────────────────────────┘

[ Add Photo/Video ]

Visibility:

○ Public
○ Connections Only

              [ Post Moment ]
```

### 30. MOMENT VISIBILITY

The user must choose visibility.

**Public**

Anyone eligible to view Moments may see it according to the platform's visibility rules.

**Connections Only**

Only the user's active connection may view it.

The backend must enforce visibility.

Do not simply hide restricted Moments from the frontend.

### 31. MOMENT INTERACTIONS

Other users may interact with Moments according to visibility permissions.

Supported actions:

* Like
* Reaction
* Comment
* View Profile
* Send Introduction

### 32. MOMENT ACTIONS

Example:

```text
┌───────────────────────────────────┐
│          MOMENT                   │
│                                   │
│       [ Photo / Video ]           │
│                                   │
│ Person A                          │
│                                   │
│ "Enjoying the weekend!"           │
│                                   │
│ ❤️ 25   💬 8                     │
│                                   │
│ [ Like ] [ Comment ]              │
│ [ View Profile ] [ Introduce ]   │
└───────────────────────────────────┘
```

### 33. MOMENT PROFILE ACTION

When a user clicks:

**View Profile**

they should see only information that the profile privacy settings permit.

Never expose protected information.

### 34. MOMENT INTRODUCTION ACTION

If a viewer is eligible to introduce themselves to the Moment owner:

```text
[ Introduce ]
```

should follow the existing Introduction + Subscription workflow.

Do not create a separate connection system for Moments.

Reuse the existing introduction workflow.

### 35. MOMENT PRIVACY

If a Moment is:

```text
Connections Only
```

only the user's active connection should be able to view it.

If:

```text
Public
```

it can be visible according to the user's privacy settings and platform rules.

The Moment's own visibility and the user's global privacy settings must work together.

---

## PART 5 — SETTINGS

Add a Settings icon to the main application interface.

The Settings area should contain:

```text
Settings
│
├── Account / General Settings
│
├── Privacy Settings
│
├── Safety Center
│
└── Logout
```

The exact navigation can follow the existing UI architecture.

### 36. LOGOUT

Logout must be available from Settings.

When selected:

1. Clear/invalidate authentication state appropriately.
2. Clear sensitive client-side state.
3. Redirect to the appropriate public page.
4. Prevent access to protected pages after logout.

---

## PART 6 — SAFETY CENTER

Create a dedicated:

**Safety Center**

The Safety Center should contain:

```text
Report User
Block User
Report Content
Unmatch
Safety Information
```

### 37. REPORT USER

Users should be able to report another user.

Example:

```text
Report User

Reason:
○ Harassment
○ Spam
○ Fake Profile
○ Inappropriate Behaviour
○ Other

Additional information:
[.........................]

[ Cancel ] [ Submit Report ]
```

The report should be stored securely for future moderation/admin functionality.

### 38. BLOCK USER

Users should be able to block another user.

When blocked:

* The blocked user should not appear in appropriate Discover results.
* The blocked user should not be able to initiate prohibited interactions.
* Existing interactions should follow the platform's blocking policy.
* Appropriate visibility should be removed.

Define behavior consistently across:

* Discover
* Moments
* Introductions
* Connections
* Notifications

The backend must enforce blocking.

### 39. REPORT CONTENT

Users should be able to report inappropriate:

* Moments
* Messages
* Other supported content

The report should identify:

* Reporter
* Content
* Report reason
* Timestamp
* Optional description

Do not allow users to manipulate the reported content ID to report unauthorized/private data.

### 40. UNMATCH

Provide an Unmatch function for an active connection.

When a user unmatches:

```text
Connection
   ↓
Unmatched
```

The active connection should be terminated according to the platform's rules.

After unmatching:

* Chat should no longer be available.
* Media sharing should no longer be available.
* Connection-only Moments visibility should be recalculated.
* Both users should no longer be treated as active connections.
* Future introduction eligibility should follow the product's rules.

Do not automatically allow immediate re-connection unless the business rules explicitly permit it.

### 41. SAFETY INFORMATION

Create a Safety Information section containing practical guidance about:

* Safe communication
* Protecting personal information
* Recognizing scams
* Reporting suspicious behavior
* Blocking users
* Avoiding sharing financial credentials
* Meeting people safely
* Using ROAD.rw responsibly

Keep this informational and user-friendly.

---

## PART 7 — PRIVACY SETTINGS

Create a dedicated:

**Privacy Settings**

Users should be able to control:

1. Profile visibility
2. Search visibility
3. Location visibility
4. Who can send introductions
5. Whether Moments are public
6. Whether their profile appears internationally

### 42. PROFILE VISIBILITY

Allow the user to control whether their profile is visible.

Example:

```text
Profile Visibility

● Visible
○ Hidden
```

The backend must respect this setting throughout Discover and other profile-discovery features.

### 43. SEARCH VISIBILITY

Allow the user to control whether their profile can appear in search/discovery results.

Example:

```text
Search Visibility

● Show my profile
○ Hide my profile
```

If disabled, the user should not appear in appropriate search/discovery results.

### 44. LOCATION VISIBILITY

Users should control whether location information is visible.

Possible options:

```text
Location Visibility

○ Show country only
○ Show country + city
○ Hide location
```

Do not expose exact residential addresses.

### 45. INTRODUCTION PRIVACY

Users should control:

**Who can send introductions**

Provide appropriate options, for example:

```text
Who can send me introductions?

○ Everyone eligible
○ Only people who meet my preferences
○ Nobody
```

Adapt the exact options to the existing ROAD.rw business logic.

The backend must enforce the selected option.

### 46. MOMENT DEFAULT VISIBILITY

Provide a setting controlling whether newly created Moments default to public.

Example:

```text
Moment Visibility

○ Public by default
● Connections only by default
```

The individual Moment should still allow the user to choose visibility if the product rules permit it.

Do not confuse:

**Default visibility**

with:

**Global privacy restriction.**

### 47. INTERNATIONAL PROFILE VISIBILITY

Allow the user to control whether their profile can appear internationally.

Example:

```text
International Visibility

● Appear internationally
○ Only appear within my allowed geographic area
```

This setting must be integrated into the Discover eligibility logic.

---

## PART 8 — INFORMATION THAT MUST NEVER BE PUBLIC

Regardless of privacy settings, never expose the following publicly:

**1. Exact Home Address**

Never expose exact residential address to Discover/Moments/public profile viewers.

**2. Private Telephone Number**

Do not expose the user's private phone number by default.

Phone number is for account/profile functionality and future verification.

**3. Payment Credentials**

Never expose:

* Card numbers
* CVV
* Payment tokens
* Bank credentials
* Payment authentication information

**4. Sensitive Account Information**

Never expose:

* Passwords
* Authentication secrets
* Security tokens
* Private account identifiers
* Internal database IDs where unnecessary
* Other sensitive security information

---

## PART 9 — PRIVACY ARCHITECTURE

Do not implement privacy only through frontend visibility.

For example, do NOT simply do:

```text
if (hidden) {
    hidePhoneNumber();
}
```

The backend response itself should omit fields that the current viewer is not authorized to see.

Use appropriate DTOs/view models.

Example:

```text
PublicProfileDTO
ConnectedProfileDTO
PrivateProfileDTO
```

or an equivalent architecture.

---

## PART 10 — DISCOVER INTEGRATION

The new privacy settings must integrate with the existing Compatibility Engine and Discover system.

Before showing a candidate, check:

```text
Profile Completed?
        ↓
Account Active?
        ↓
Profile Visible?
        ↓
Search Visible?
        ↓
International Visibility?
        ↓
Gender Eligibility?
        ↓
Blocked?
        ↓
Existing Connection?
        ↓
Compatibility Calculation
        ↓
Discover
```

Do not calculate or expose candidates who are clearly ineligible.

---

## PART 11 — INTRODUCTION INTEGRATION

Before allowing an introduction:

Check:

```text
Authenticated?
     ↓
Candidate eligible?
     ↓
Candidate allows introductions?
     ↓
Sender has required subscription?
     ↓
No duplicate request?
     ↓
No active connection?
     ↓
Send introduction
```

---

## PART 12 — BLOCKING INTEGRATION

Blocked users must be excluded from relevant interactions.

For example:

```text
A blocks B
```

then B should not be able to:

* Send introduction to A
* View restricted profile information
* Interact with A's content where blocking requires exclusion
* Start a new connection
* Send connection-related requests

Apply the rule consistently across the system.

---

## PART 13 — DATABASE DESIGN

Inspect the existing database first.

Add only the entities/tables required by the new functionality.

Potential models may include:

```text
City
Introduction
Connection
Message
MessageAttachment
Moment
MomentReaction
MomentComment
UserBlock
UserReport
ContentReport
PrivacySettings
SafetyAction
```

These are conceptual suggestions.

If equivalent existing models exist, extend them instead of creating duplicates.

---

## PART 14 — AUDITABILITY

Important actions should be traceable where appropriate.

Examples:

* Introduction sent
* Introduction cancelled
* Introduction accepted
* Introduction rejected
* Connection created
* Connection unmatched
* User blocked
* User unblocked
* User reported
* Content reported

Do not permanently delete important relationship/security records unless the system's data-retention policy explicitly allows it.

Prefer statuses/soft deletion where appropriate.

---

## PART 15 — SECURITY

All new APIs must require proper authentication where necessary.

Backend authorization must verify:

**Messages**

User belongs to active connection.

**Attachments**

User belongs to active connection.

**Moments**

Viewer is authorized according to Moment visibility.

**Profile**

Viewer is authorized according to privacy settings.

**Introductions**

Sender and recipient are eligible.

**Reports**

Reporter is authorized to report the referenced content/user.

**Blocking**

User can only manage their own block relationships.

Never trust user IDs supplied by the frontend.

Derive the authenticated user from the authentication/security context.

---

## PART 16 — NOTIFICATIONS

Integrate the new functionality with the existing notification system.

Examples:

**Introduction**

```text
You received a new introduction.
```

**Acceptance**

```text
Your introduction was accepted.
You are now connected.
```

**Message**

```text
You received a new message.
```

**Moment**

Appropriate notifications for reactions/comments where enabled.

**Report/Block**

Do not expose unnecessary security information to the reported/blocked user.

---

## PART 17 — RESPONSIVE UI

All new interfaces must work on:

* Desktop
* Tablet
* Mobile

Especially:

* Discover cards
* Introductions tables
* Chat
* File upload
* Moments
* Settings
* Privacy settings
* Safety Center

For tables on small screens, use responsive alternatives such as horizontal scrolling or responsive cards.

---

## PART 18 — ERROR HANDLING

Every new feature must have:

* Loading state
* Empty state
* Error state
* Success feedback
* Validation messages
* Network failure handling

Do not leave blank screens when an API fails.

---

## PART 19 — TESTING

Thoroughly test the following.

**City**

* Country selection works.
* Only corresponding cities appear.
* Search works.
* 20+ cities/towns exist for each supported country.
* + New City works.
* New city is associated with correct country.
* Duplicate city prevention works.

**Phone**

Test multiple countries.

Verify:

* Country code appears.
* Flag appears.
* Phone formatting works.
* Country-specific validation works.
* Invalid numbers are rejected.
* Normalized number is stored correctly.

**Introductions**

Test:

```text
Sent
Received
Pending
Accepted
Rejected
Cancelled
```

Test:

* Cancel
* Delete/soft delete
* Accept
* Reject
* Duplicate prevention

**One Connection Rule**

Test:

```text
A → B Pending
A → C Pending
A → D Pending
```

B accepts.

Expected:

```text
A ↔ B Active

A → C Cancelled
A → D Cancelled
```

Also test simultaneous acceptance.

Only one connection must succeed.

**Chat**

Test:

* Text message.
* Message persistence.
* Real-time delivery.
* Conversation history.
* Unauthorized chat access.
* Connection termination.
* Message timestamps.

**Files**

Test:

* Image upload.
* Video upload.
* Audio upload.
* PDF upload.
* Document upload.
* Invalid file.
* Oversized file.
* Unauthorized file access.

**Moments**

Test:

* Create Moment.
* Public visibility.
* Connections-only visibility.
* Like.
* Reaction.
* Comment.
* View Profile.
* Introduce.
* Privacy restrictions.

**Safety**

Test:

* Report user.
* Block user.
* Report content.
* Unmatch.
* Safety information.

**Privacy**

Test:

* Profile visibility.
* Search visibility.
* Location visibility.
* Introduction permissions.
* Moment default visibility.
* International visibility.

Verify that privacy is enforced by backend APIs.

---

## PART 20 — ACCEPTANCE CRITERIA

The implementation is complete only when:

**Profile**

* 20+ cities/towns are seeded per supported country.
* City selection depends on country.
* City search works.
* New City/Town can be created.
* Phone country codes are available.
* Phone numbers are country-aware and validated.

**Introductions**

* Sent and Received introductions are separate tabs.
* Both use tables.
* Status is displayed.
* Pending sent introductions can be cancelled.
* Received introductions can be accepted/rejected.
* Duplicate introductions are prevented.
* One active connection per user is enforced.
* Other pending requests are automatically cancelled after acceptance.

**Connections**

* Connected users can chat.
* Messages persist.
* Real-time communication works where supported.
* Images can be shared.
* Videos can be shared.
* Audio/music can be shared.
* PDFs/documents can be shared.
* Unauthorized users cannot access conversations/files.

**Moments**

* Moments can be created.
* Public/Connections-only visibility works.
* Likes work.
* Reactions work.
* Comments work.
* View Profile works according to privacy.
* Introduce works through the existing subscription/introduction system.

**Settings**

Settings contains:

```text
Logout
Safety Center
Privacy Settings
```

**Safety Center**

Contains:

```text
Report User
Block User
Report Content
Unmatch
Safety Information
```

**Privacy**

Users can control:

```text
Profile visibility
Search visibility
Location visibility
Who can send introductions
Moment default/public visibility
International profile visibility
```

The following are NEVER publicly exposed:

```text
Exact home address
Private telephone number
Payment credentials
Sensitive account information
```

---

## PART 21 — DEVELOPMENT ORDER

Implement in this order:

**STEP 1**
Inspect current architecture and existing implementations.

**STEP 2**
Implement Country → City data model and seeding.

**STEP 3**
Implement City search and + New City.

**STEP 4**
Implement international phone country-code selection and validation.

**STEP 5**
Implement Introductions page with Sent/Received tabs and tables.

**STEP 6**
Implement introduction state management and cancellation.

**STEP 7**
Strengthen one-active-connection enforcement.

**STEP 8**
Implement automatic cancellation of competing pending requests.

**STEP 9**
Implement Connections chat backend.

**STEP 10**
Implement real-time messaging.

**STEP 11**
Implement secure file attachments.

**STEP 12**
Implement chat frontend.

**STEP 13**
Implement Moments backend.

**STEP 14**
Implement Moments frontend.

**STEP 15**
Implement reactions, comments, profile viewing and Introduction integration.

**STEP 16**
Implement Settings.

**STEP 17**
Implement Safety Center.

**STEP 18**
Implement Privacy Settings.

**STEP 19**
Integrate Privacy/Safety rules with Discover, Introductions, Moments and Connections.

**STEP 20**
Run backend tests.

**STEP 21**
Run frontend tests/build.

**STEP 22**
Test the complete end-to-end user journey.

**STEP 23**
Fix all discovered errors.

---

## FINAL END-TO-END USER FLOW

The resulting ROAD.rw system should support this overall flow:

```text
LOGIN
  ↓
COMPLETED PROFILE
  ↓
DISCOVER
  ↓
COMPATIBILITY ENGINE
  ↓
MATCHES
  ↓
INTRODUCE
  ↓
SUBSCRIPTION CHECK
  ↓
SEND INTRODUCTION
  ↓
INTRODUCTIONS
  ↓
RECIPIENT ACCEPTS
  ↓
ONE ACTIVE CONNECTION
  ↓
CONNECTIONS
  ↓
CHAT
  ↓
PHOTO / VIDEO / AUDIO / DOCUMENT SHARING
```

At the same time:

```text
MOMENTS
  ↓
PUBLIC OR CONNECTIONS ONLY
  ↓
LIKE / REACT / COMMENT
  ↓
VIEW PROFILE
  ↓
INTRODUCE
```

And:

```text
SETTINGS
  ├── Privacy Settings
  ├── Safety Center
  │     ├── Report User
  │     ├── Block User
  │     ├── Report Content
  │     ├── Unmatch
  │     └── Safety Information
  │
  └── Logout
```

---

## CRITICAL IMPLEMENTATION PRINCIPLES

1. Backend is the source of truth for security and business rules.
2. Never rely only on frontend restrictions.
3. Never expose private profile information through APIs unnecessarily.
4. Never expose exact addresses publicly.
5. Never expose private phone numbers by default.
6. Never expose payment credentials.
7. Never allow more than one active connection per individual.
8. Multiple pending introductions are allowed before acceptance.
9. Once one request becomes accepted, conflicting pending requests must automatically become cancelled.
10. Only connected individuals can communicate through Connections.
11. Only authorized viewers can access Moments.
12. Privacy settings must be enforced server-side.
13. Blocked users must be excluded from prohibited interactions.
14. Use transactions for critical connection operations.
15. Do not create duplicate entities or APIs if existing implementations can be extended.
16. Keep the Compatibility Engine architecture intact.
17. Do not break Authentication, Profile Management, Discover, or Subscription functionality.
18. Build the system so that future moderation, verification, payment, and advanced compatibility features can be added without major rewrites.

---

## FINAL INSTRUCTION

Do not merely describe these changes. Inspect the existing ROAD.rw project and implement them directly.

Work incrementally.

After each major module:

1. Build/test it.
2. Fix errors.
3. Verify database changes.
4. Verify API behavior.
5. Verify frontend behavior.
6. Continue to the next module.

At the end, provide:

* Files/components created.
* Files/components modified.
* Database changes.
* API endpoints added/modified.
* Major business rules implemented.
* Tests performed.
* Any remaining issues or decisions requiring human confirmation.

Do not proceed to unrelated features until all functionality described in this prompt is implemented and stable.


