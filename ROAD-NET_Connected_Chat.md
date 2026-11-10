# ROAD.rw — Connected Users, Introductions, Profile Images & Chat Attachments Implementation Prompt

## Objective

Implement the following enhancements in the existing ROAD.rw application.

**Important:** Before changing anything, inspect the existing Spring Boot backend, React frontend, database entities, repositories, services, controllers, security configuration, WebSocket/chat implementation, Discover module, Introductions module, Connections module, Notifications, and existing file/image handling.

Do **not** create duplicate entities, APIs, components, services, or database tables if equivalent functionality already exists. Reuse and extend the current architecture.

The existing Compatibility Engine, Discover logic, Authentication, Profile Management, Subscription, Introductions, Connections, and Notifications functionality must continue working.

---

# 1. Disable "Introduce" for Already Connected Individuals

## Business Rule

Suppose:

* Individual A is connected with Individual GB.

When Individual A sees Individual GB on the **Discover** page:

* The `Introduce` button must be disabled.
* Individual A must not be able to send another introduction to Individual GB.
* The same rule must apply in the opposite direction.

The button should remain disabled **for as long as the connection is active**.

### Example

```text
Individual A
     |
     | Active Connection
     ↓
Individual GB
```

On A's Discover page:

```text
Individual GB
87% Compatible

[ Introduce ]  ← DISABLED
```

The UI should make it clear that the user is already connected.

Possible disabled label:

```text
Connected
```

or

```text
Already Connected
```

Use the existing ROAD.rw UI design instead of introducing an unrelated visual style.

## Backend Enforcement

Do not rely only on disabling the button in React.

The backend must also prevent an introduction from being created when:

```text
sender == recipient
OR
an active connection already exists
OR
a valid connection exists between the two individuals
```

The API should return an appropriate business error such as:

```text
You are already connected with this individual.
```

The Discover API should preferably provide enough information for the frontend to know whether the candidate is already connected.

For example, if appropriate to the existing DTO:

```json
{
  "userId": "...",
  "displayName": "...",
  "compatibilityScore": 87,
  "isConnected": true,
  "canIntroduce": false
}
```

Do not expose unnecessary private information.

---

# 2. Show Unread/New Message Count on Connections

## Requirement

When two individuals are connected and one sends a message to the other, the receiver's **Connections** navigation/menu item must display the number of relevant unread/new messages.

The presentation should work similarly to how the existing **Notifications** count/badge is displayed.

### Example

Current navigation:

```text
Discover
Introductions
Connections
Marketplace
Profile
Subscription
Notifications
```

After Individual A sends 3 unread messages to Individual GB:

```text
Connections ③
```

or using the existing notification badge style:

```text
Connections [3]
```

Use the same visual language already used by Notifications.

## Important Behavior

The count should represent **unread messages**, not simply the total number of messages ever sent.

Example:

```text
A sends:
Message 1
Message 2
Message 3
```

If GB has not opened the conversation:

```text
Connections 3
```

When GB opens the conversation and the messages become read:

```text
Connections
```

The badge should disappear or decrease appropriately.

If GB receives:

```text
A → Message 1
A → Message 2
```

and then reads only Message 1:

```text
Connections 1
```

## Backend

Inspect the existing Message entity/model.

If it already has a read/unread mechanism, reuse it.

If not, implement an appropriate mechanism such as:

```text
Message
- id
- conversation/connection
- sender
- receiver
- content
- createdAt
- readAt
- isRead
```

Do not duplicate fields if equivalent fields already exist.

Create or extend an API that can return the user's unread message count.

For example:

```http
GET /api/messages/unread/count
```

or integrate the count into an existing Connections/Notifications endpoint if that fits the current architecture.

## Frontend

Display the unread count on the Connections navigation item.

Reuse the existing Notifications badge component/style if possible.

The count must update when:

* a new message arrives
* the user opens a conversation
* messages are marked as read
* the user navigates between pages

If the existing chat uses WebSocket/STOMP, update the badge in real time when possible.

Do not require a full page refresh just to display a newly received message count if the existing architecture supports real-time updates.

---

# 3. Add "Delete" Button to Introductions

The existing **Introductions** page must remain in **tabular format**.

There should be:

## Sent Introductions

Columns should remain appropriate to the existing implementation, for example:

| Person        | Status    | Date | Action          |
| ------------- | --------- | ---- | --------------- |
| Individual GB | Pending   | ...  | Cancel / Delete |
| Individual X  | Accepted  | ...  | Delete          |
| Individual Y  | Cancelled | ...  | Delete          |

## Received Introductions

For example:

| Person       | Status    | Date | Action          |
| ------------ | --------- | ---- | --------------- |
| Individual A | Pending   | ...  | Accept / Reject |
| Individual X | Accepted  | ...  | Delete          |
| Individual Y | Cancelled | ...  | Delete          |

### New Requirement

For **all introduction statuses**:

```text
Pending
Cancelled
Accepted
```

add a:

```text
Delete
```

button.

The existing actions must remain.

For example:

### Pending Sent Introduction

```text
[ Cancel ] [ Delete ]
```

### Cancelled Introduction

```text
[ Delete ]
```

### Accepted Introduction

```text
[ Delete ]
```

### Pending Received Introduction

```text
[ Accept ] [ Reject ] [ Delete ]
```

Adapt the exact actions according to the existing business rules.

## Important

Deleting an introduction from the user's view should preferably be implemented as **soft deletion**, especially if the existing application maintains audit/history.

Do not physically destroy important relationship history unless the existing architecture explicitly requires permanent deletion.

For example:

```text
deletedBy
deletedAt
isDeleted
```

or an equivalent existing mechanism.

A deleted introduction should no longer appear in the user's normal Introductions table.

However, backend integrity/audit requirements should be preserved where appropriate.

## Backend Security

A user must only be able to delete their own introduction records.

For example:

```text
Individual A cannot delete Individual B's unrelated introduction.
```

The backend must verify ownership/participation.

---

# 4. Connected Individuals Can View and Zoom Profile Images

## Requirement

Inside **Connections**, connected individuals must be able to view the other person's profile image.

The image must be clickable.

### Example

Connections page:

```text
--------------------------------
| Profile Image | Individual GB |
|               | Connected     |
--------------------------------
```

When the user clicks the profile image:

```text
        ┌─────────────────────┐
        │                     │
        │    PROFILE IMAGE    │
        │                     │
        │                     │
        └─────────────────────┘
```

Open it in a modal/lightbox.

## Image Viewer Requirements

The viewer should allow the connected user to:

* click the image
* enlarge/zoom the image
* view the image clearly
* close the viewer
* optionally use zoom controls if appropriate

Suggested controls:

```text
[ - ] [ Zoom ] [ + ] [ Close ]
```

A simple modern image lightbox is acceptable.

## Privacy/Security

Only users who are actually connected should be able to access protected profile images if the image is intended to be connection-only.

Do NOT simply expose a permanent public file URL if the image is supposed to be protected.

Backend authorization must verify:

```text
Requester
      ↓
Is authenticated?
      ↓
Is requester connected with profile owner?
      ↓
YES → allow image access
NO  → deny
```

Do not trust a frontend `connectionId` or user ID without authorization verification.

## Image Quality

Use an appropriate image display strategy so that clicking the thumbnail opens a larger version where available.

Avoid unnecessarily downloading huge images for the normal Connections list.

---

# 5. Add File Attachments to Chat

Enhance the existing **Connections chat system** so connected individuals can send file attachments.

The chat should support at minimum:

```text
Photos
Documents
Other files
```

Examples:

### Images

```text
.jpg
.jpeg
.png
.webp
.gif
```

### Documents

```text
.pdf
.doc
.docx
.xls
.xlsx
.ppt
.pptx
.txt
```

### Other Files

Allow other reasonable file types according to the application's security policy.

Do not blindly allow dangerous executable files.

---

# Chat UI

Add an attachment button near the message input.

Example:

```text
┌─────────────────────────────────────────────┐
│ Type your message...                  📎   │
└─────────────────────────────────────────────┘
                                  [Send]
```

Clicking the attachment icon should open the operating system file picker.

Allow the user to select one or multiple files if the existing architecture supports it.

Before sending, display selected attachments.

Example:

```text
Selected files:

📷 photo.jpg             2.1 MB    [Remove]
📄 document.pdf          800 KB    [Remove]

[Send]
```

The user should be able to remove an attachment before sending.

---

# Message Structure

Inspect the current Message implementation first.

If the existing architecture separates messages and attachments, use/extend that structure.

A suitable conceptual structure is:

```text
Message
---------
id
sender
receiver/conversation
content
createdAt
readAt
...

MessageAttachment
-----------------
id
message
originalFilename
storedFilename
storagePath / objectKey
mimeType
fileSize
createdAt
```

Do NOT create duplicate models if equivalent ones already exist.

Attachments should belong to messages.

---

# Sending Attachments

A message may contain:

### Text only

```text
Hello, how are you?
```

### File only

```text
[photo.jpg]
```

### Text + file

```text
Here is the photo we discussed.

[photo.jpg]
```

The system should support these cases.

---

# Attachment Validation

Security is extremely important.

Never trust:

```text
Browser filename
Browser MIME type
Frontend validation
```

The backend must validate uploaded files.

Validate at minimum:

### File size

Have configurable limits.

For example:

```properties
spring.servlet.multipart.max-file-size=...
spring.servlet.multipart.max-request-size=...
```

Use values appropriate to the existing project.

### File type

Validate allowed MIME types/extensions.

Reject dangerous files such as executable files unless there is a very specific legitimate requirement.

### Filename

Sanitize filenames.

Never use a raw user-provided filename directly as a server filesystem path.

Generate safe storage names, for example:

```text
UUID + extension
```

### Storage

Prefer:

```text
File/Object Storage
        ↓
Database stores metadata
```

rather than storing large binary files directly inside normal relational database rows.

Reuse the application's existing storage mechanism if one already exists.

---

# Attachment Download/View Security

A user must only be able to access attachments belonging to conversations they are authorized to access.

For every attachment request:

```text
Authenticated user?
        ↓
Is user a member of the conversation?
        ↓
Is the connection still active?
        ↓
YES → allow
NO  → deny
```

If the connection is unmatched/disconnected, previously shared attachments should no longer be accessible through the normal chat interface unless the product's existing policy explicitly says otherwise.

Do not expose attachment storage paths directly.

Use authorized backend endpoints.

For example:

```http
GET /api/messages/attachments/{attachmentId}
```

The backend must verify authorization before returning the file.

---

# Chat Attachment UI

## Images

Display image attachments as thumbnails where appropriate.

Example:

```text
┌──────────────┐
│              │
│    PHOTO     │
│              │
└──────────────┘
```

Clicking the image can open the existing image viewer/lightbox.

## Documents

Display something like:

```text
📄 contract.pdf
1.4 MB

[Open] [Download]
```

## Other Files

Display:

```text
📎 filename.zip
2.3 MB

[Download]
```

Use appropriate icons according to file type.

---

# Real-Time Chat Integration

Inspect whether the current chat uses WebSocket/STOMP or another real-time mechanism.

If WebSocket/STOMP already exists:

* integrate attachment messages into the existing real-time flow
* do not create a second messaging architecture

A newly sent attachment message should appear for the receiver without requiring a manual page refresh where possible.

Example:

```text
A sends photo
      ↓
Backend
      ↓
Persist message + attachment metadata
      ↓
WebSocket event
      ↓
GB receives new message
      ↓
Connections unread count increases
```

---

# 6. Interaction Between These Features

All these features must work together.

## Scenario

Individual A and Individual GB become connected.

### Discover

GB appears on A's Discover page:

```text
Individual GB
87% Compatible

[ Connected ]
```

The `Introduce` button is disabled.

### Connections

A opens Connections and sees:

```text
Individual GB
[Profile Image]

Unread messages: 2
```

A can click GB's profile image and zoom it.

### Chat

A sends:

```text
Hello GB!
```

and attaches:

```text
photo.jpg
```

GB receives:

```text
Hello GB!

📷 photo.jpg
```

If GB has not opened the conversation:

```text
Connections 2
```

depending on the existing unread-message counting policy.

When GB opens the conversation:

```text
Connections
```

or the badge decreases accordingly.

---

# 7. Unmatch/Disconnect Integration

The existing Safety Center contains **Unmatch**.

Ensure these new features respect the connection lifecycle.

When:

```text
A ↔ GB
```

is active:

* Introduce is disabled
* Chat is enabled
* Profile image viewing is enabled
* Attachments are enabled

After:

```text
A ↔ GB
```

is unmatched:

* Introduce must no longer appear as enabled merely because an old connection existed; follow the existing re-connection policy
* Chat must be disabled
* Sending messages must be blocked by backend
* Sending attachments must be blocked
* Protected connection-only profile image access must be blocked
* Existing connection should no longer appear as active
* Unread connection count should be recalculated appropriately

Do not automatically invent a new re-connection rule. Reuse the existing ROAD.rw business rule.

---

# 8. Backend Security Requirements

All critical rules must be enforced server-side.

Never depend only on React.

The backend must verify:

### Introductions

```text
Is authenticated?
Is recipient eligible?
Is already connected?
Is duplicate introduction?
Does subscription requirement pass?
Does privacy setting allow introductions?
Is user blocked?
```

### Messages

```text
Is authenticated?
Is sender part of the connection?
Is connection active?
Is receiver the other connection member?
```

### Attachments

```text
Is authenticated?
Is message owned by/accessible to requester?
Is requester part of active connection?
Is file type allowed?
Is file size allowed?
```

### Profile Images

```text
Is authenticated?
Is profile owner connected with requester?
```

### Introduction Delete

```text
Is authenticated?
Is requester a participant in the introduction?
```

---

# 9. Frontend Requirements

Maintain the existing ROAD.rw visual design.

Do not redesign unrelated pages.

Ensure:

* responsive desktop UI
* tablet support
* mobile support
* loading states
* empty states
* error states
* success feedback
* disabled button states
* upload progress where practical
* file validation messages
* network error handling
* confirmation dialogs for destructive actions such as Delete/Unmatch where appropriate

Tables on small screens should remain usable through responsive scrolling or an appropriate card presentation while preserving the table-based desktop experience.

---

# 10. API Design

First inspect existing APIs.

Reuse existing endpoints whenever possible.

Only introduce new endpoints where required.

Potential endpoints may include:

```http
GET    /api/discover
GET    /api/connections
GET    /api/messages/unread/count

GET    /api/connections/{id}/messages
POST   /api/connections/{id}/messages
POST   /api/connections/{id}/attachments

PATCH  /api/messages/{id}/read

GET    /api/introductions
POST   /api/introductions
POST   /api/introductions/{id}/accept
POST   /api/introductions/{id}/reject
POST   /api/introductions/{id}/cancel
DELETE /api/introductions/{id}

GET    /api/profiles/{id}/image
```

These are examples only.

**Do not implement these exact endpoints blindly.**

Inspect the current API naming conventions and extend the existing structure consistently.

---

# 11. Database Changes

Inspect the existing database before creating migrations.

Possible changes may include:

```text
Message
    ↓
readAt / isRead

MessageAttachment
    ↓
attachment metadata

Introduction
    ↓
deletedAt / deletedBy / isDeleted
```

Only add fields/tables that are actually missing.

Create proper database migrations using the project's existing migration system.

Do not manually modify production database structure without a migration.

---

# 12. Testing Requirements

Implement backend and frontend tests for the new functionality.

## Discover

Test:

* connected individual appears
* Introduce disabled
* backend rejects introduction attempt
* unconnected individual can still be introduced when eligible

## Connections

Test:

* active connection can access chat
* non-connected user cannot access chat
* connected user can view profile image
* non-connected user cannot access protected profile image
* unmatched users cannot continue chatting

## Unread Messages

Test:

```text
A → GB message
```

GB unread count increases.

After GB reads the message:

```text
unread count decreases
```

Test multiple unread messages.

## Introductions

Test:

* pending delete
* cancelled delete
* accepted delete
* unauthorized deletion
* table remains functional
* existing Cancel/Accept/Reject actions still work

## Attachments

Test:

* image upload
* PDF upload
* document upload
* valid file download/view
* invalid file rejection
* oversized file rejection
* dangerous file rejection
* unauthorized attachment access
* attachment message persistence
* attachment displayed in chat

## Connection Security

Test:

```text
A ↔ B connected
```

A can chat with B.

```text
A ↔ C not connected
```

A cannot access C's chat or attachments.

---

# 13. Development Process

Follow this order.

## Step 1 — Inspect

Analyze:

```text
Backend structure
Frontend structure
Database schema
Authentication/security
Discover
Introductions
Connections
Messages
Notifications
File storage
WebSocket
Profile image handling
```

Identify existing reusable components.

## Step 2 — Implement Discover Connection State

Implement:

```text
isConnected
canIntroduce
```

and disable Introduce for connected individuals.

## Step 3 — Implement Unread Connections Badge

Reuse the Notifications badge mechanism where possible.

## Step 4 — Implement Introduction Delete

Add Delete to:

```text
Pending
Cancelled
Accepted
```

while preserving the existing tabular layout.

## Step 5 — Implement Connected Profile Image Viewer

Add clickable profile image + modal/zoom functionality.

## Step 6 — Implement Chat Attachments

Implement:

```text
Upload
Validation
Storage
Metadata
Message association
Authorization
Display
Download/view
```

## Step 7 — Integrate Real-Time Events

If WebSocket/STOMP exists:

```text
new message
attachment message
read message
unread count
```

should integrate into the existing real-time architecture.

## Step 8 — Test

Run:

```text
Backend tests
Frontend tests
Build
Application startup
Database migrations
End-to-end flow
```

Fix all errors before finishing.

---

# 14. Critical Rules — Do Not Break

Do NOT:

* duplicate existing entities
* duplicate existing APIs
* duplicate existing notification systems
* create a second chat system
* create a second file-storage system unnecessarily
* remove the existing tabular Introductions layout
* remove existing Accept/Reject/Cancel functionality
* allow connected users to send new introductions to each other
* rely only on frontend security
* expose protected profile images publicly
* expose chat attachments without authorization
* allow users to chat after an active connection has ended
* expose private profile information unnecessarily
* break Discover compatibility calculations
* break Subscription logic
* break Authentication
* break existing Connections
* break Notifications

---

# 15. Final Acceptance Flow

The following complete scenario must work:

```text
Individual A
      ↓
Discovers Individual GB
      ↓
Compatibility Engine calculates match
      ↓
A and GB become connected
      ↓
Discover shows GB as:
"Connected"
      ↓
Introduce button disabled
      ↓
A opens Connections
      ↓
GB profile image visible
      ↓
A clicks image
      ↓
Image opens in zoom/lightbox
      ↓
A opens chat
      ↓
A sends text message
      ↓
A attaches photo/document/file
      ↓
GB receives message
      ↓
GB's Connections badge increases
      ↓
GB opens chat
      ↓
Messages become read
      ↓
Connections badge decreases/disappears
      ↓
A and GB remain connected
      ↓
Neither can introduce to the other
```

Also verify:

```text
A ↔ GB
```

after Unmatch:

```text
Chat disabled
Attachment sending disabled
Protected profile image access disabled
Active connection removed
```

All behavior must be enforced by the backend as well as reflected in the frontend.

---

# 16. Final Implementation Report

After implementation, provide a concise report containing:

### Files Created

List every newly created file.

### Files Modified

List every modified file and explain why.

### Database Changes

List:

* tables created
* columns added
* migrations created

### API Changes

List:

* existing endpoints modified
* new endpoints created
* request/response purpose

### Business Rules Implemented

Confirm:

* connected users cannot introduce each other
* unread message count appears on Connections
* introduction Delete works for Pending/Cancelled/Accepted
* connected users can zoom profile images
* connected users can send attachments
* backend authorization is enforced

### Testing

Report:

```text
Backend tests: PASS/FAIL
Frontend tests: PASS/FAIL
Build: PASS/FAIL
Database migration: PASS/FAIL
End-to-end flow: PASS/FAIL
```

### Remaining Issues

Clearly identify anything that could not be completed instead of hiding errors.

Implement the functionality directly in the existing ROAD.rw project rather than merely explaining how it could be implemented.
