# ROAD.rw — Managed Profiles / Road Manager Analysis

## Overview

Road.rw can include a **Road Manager** feature that allows one authorized person to manage multiple Road profiles on behalf of other people, while keeping ownership and consent with each individual.

The key concept is:

**Person → Manager → Road.rw**

A manager can be authorized to manage several people's profiles.

Examples:

- A family member manages an elderly person's profile.
- A guardian manages an eligible person's profile.
- An assistant manages profiles for clients.
- An organization manages profiles for its members.

The manager does **not** become the owner of those profiles.

---

## 1. One Manager Account

The manager has a dashboard such as:

### MY MANAGED PROFILES

| Person | Status | Appointment | Management |
|---|---|---|---|
| Profile A | Active | Today 15:00 | Manage |
| Profile B | Paused | — | Manage |
| Profile C | Active | Friday | Manage |

This allows one person to manage:

**5 → 20 → 100+ profiles**

depending on the approved account type and applicable permissions.

---

## 2. What the Manager Can Do

### PROFILE

Depending on permissions, a manager can:

- Create a profile
- Edit permitted information
- Activate a profile
- Pause a profile
- Disable a profile
- Reactivate a profile
- Update operational status

### APPOINTMENTS

A manager can potentially:

- Create an appointment
- Reschedule an appointment
- Cancel an appointment
- Confirm attendance
- View upcoming appointments

### COMMUNICATION

Depending on permission:

- Receive notifications
- Send approved messages
- Manage requests
- Coordinate meetings

### STATUS

The manager can update operational status such as:

- Available
- Busy
- Away
- Available for appointment
- Unavailable
- Temporarily inactive

---

## 3. Ownership Must Remain Separate

This is a critical architectural rule.

If:

**Manager A manages Profiles B, C and D**

the database should still recognize the original owner.

Example:

```text
Profile B
Owner = Person B
Manager = Manager A
```

Not:

```text
Profile B
Owner = Manager A
```

The manager is an authorized administrator/representative, not automatically the owner.

This distinction protects the people whose profiles are being managed.

---

## 4. Permission System

Managers should not automatically receive unlimited access.

Create granular permissions such as:

### VIEW

Can see permitted profile information.

### MANAGE

Can update permitted profile information.

### SCHEDULE

Can create and manage appointments.

### STATUS

Can activate, pause, or update operational status.

### COMMUNICATE

Can communicate on behalf of the person where explicitly authorized.

### FULL MANAGEMENT

Provides all permitted management functions subject to platform rules.

Permissions should be explicit and revocable.

---

## 5. Consent Is the Foundation

When someone wants to manage another person's Road profile:

### Manager Sends Request

The profile owner receives a request such as:

> **Pierre wants to manage your Road profile.**

The person can choose:

**Allow**

or

**Decline**

If they allow it, they can choose exactly what Pierre is permitted to manage:

- ☑ Appointments
- ☑ Status
- ☑ Profile information
- ☐ Communication
- ☐ Full management

This creates a transparent authorization process.

---

## 6. Management History / Audit Trail

Every important management action should be recorded.

Examples:

> **09:42 — Manager changed status to Available**

> **10:15 — Manager scheduled appointment**

> **11:03 — Profile owner changed management permission**

This creates an **audit trail**.

An audit trail becomes especially important when one person manages many other people.

The system should be able to answer:

- Who performed the action?
- Which profile was affected?
- What was changed?
- When was it changed?
- What permission allowed the action?
- Was the action performed by the owner or an authorized manager?

---

## 7. Profile Management Types

Road can distinguish between different management models.

### SELF-MANAGED

The person manages their own profile.

### MANAGED

Another authorized person manages the profile.

### ORGANIZATION-MANAGED

An approved organization manages multiple profiles.

This creates transparency around:

- Who owns the profile?
- Who manages it?
- What authority do they have?
- What actions have they performed?

---

## 8. Protection and Safety

The managed-profile system can support Road's broader protection objectives by making management relationships visible and accountable.

Instead of simply having a general safety mechanism, Road can explicitly track:

```text
Profile Owner
      ↓
Authorized Manager
      ↓
Permissions
      ↓
Actions
      ↓
Audit History
```

This provides a clearer record of who is responsible for managing a profile.

---

## 9. Child and Minor Protection

For minors or otherwise protected users, the platform should not simply allow any adult to create and control a profile without safeguards.

A safer model is:

```text
Guardian / Authorized Organization
          ↓
Verification
          ↓
Appropriate Permissions
          ↓
Managed Profile
```

Additional restrictions should apply to dating functionality.

For example:

**Minor profile ≠ adult dating marketplace**

The managed-profile system must not become a mechanism for adults to arrange romantic or sexual contacts for minors.

Any minor-related functionality should be designed around applicable child-safety, privacy, consent, and legal requirements.

---

## 10. Suggested Feature Name

A clear product name would be:

# ROAD MANAGER

And the relationship can be called:

**Managed Profile**

This makes the feature easy to understand.

---

## 11. Proposed Road.rw Architecture

```text
ROAD.rw
│
├── Personal Profile
│
├── Road Manager
│     │
│     ├── Managed Profiles
│     ├── Appointments
│     ├── Status
│     ├── Permissions
│     └── Activity Log
│
├── Road Points
├── Road Status
├── Road Cards
├── Events
└── Road Wallet
```

---

## 12. Core Concept

The feature can be summarized as:

> **Road Manager allows an authorized person to manage multiple Road profiles on behalf of their owners—without taking ownership of those profiles.**

This should be treated as a feature addition to Road.rw rather than a replacement for the existing architecture.

---

## 13. Recommended Functional Flow

### Step 1 — Profile Owner Exists

A person has their own Road.rw profile.

### Step 2 — Manager Requests Access

The proposed manager sends a management request.

### Step 3 — Owner Reviews Request

The owner sees:

- Manager identity
- Requested permissions
- Scope of access
- Optional expiration period

### Step 4 — Owner Approves or Declines

If approved, the manager receives only the selected permissions.

### Step 5 — Manager Uses Dashboard

The manager can access the authorized profiles from:

**Road Manager → Managed Profiles**

### Step 6 — Actions Are Recorded

Every significant action is stored in the activity/audit history.

### Step 7 — Owner Can Revoke Access

The profile owner can revoke or modify permissions.

---

## 14. Example Dashboard Structure

```text
ROAD MANAGER

────────────────────────────────────

Managed Profiles       + Add Profile

[ Profile A ]
Status: Active
Next appointment: Today 15:00
Permissions: Profile + Status + Appointments
[Manage]

[ Profile B ]
Status: Paused
Next appointment: —
Permissions: View + Appointments
[Manage]

[ Profile C ]
Status: Active
Next appointment: Friday 10:00
Permissions: Full Management
[Manage]

────────────────────────────────────

Pending Requests: 2

Recent Activity
• Profile A — appointment scheduled
• Profile B — status changed
• Profile C — permission updated
```

---

## 15. Profile Detail View

When a manager opens a managed profile:

```text
PROFILE

Name: Profile A
Owner: Person A
Managed by: Manager X

Status
[ Active ]

Permissions
✓ View
✓ Manage
✓ Schedule
✓ Status
✗ Communicate

Upcoming Appointment
Friday — 15:00

Recent Activity
09:42 — Status changed to Active
10:15 — Appointment scheduled
```

---

## 16. Data Model Concept

A simple conceptual relationship could look like:

```text
User
 ├── owns → Profile
 │
 └── manages → ManagedProfileRelationship
                         │
                         ├── targetProfile
                         ├── permissions
                         ├── status
                         ├── grantedAt
                         ├── expiresAt
                         └── revokedAt
```

The relationship should be stored separately from ownership.

Example:

```text
Profile
- id
- ownerId
- status
- profileData

ProfileManager
- id
- profileId
- managerId
- permissions[]
- grantedAt
- expiresAt
- revokedAt
- status
```

And an audit model:

```text
ManagementActivity
- id
- profileId
- actorId
- action
- previousValue
- newValue
- timestamp
- permissionUsed
```

---

## 17. Important Security Principles

The Road Manager system should follow these principles:

1. **Owner-first control**
2. **Least-privilege permissions**
3. **Explicit authorization**
4. **Revocable access**
5. **Audit logging**
6. **Clear manager identity**
7. **Session/account security**
8. **Protection against unauthorized profile takeover**
9. **Additional safeguards for minors and protected users**
10. **Clear separation between ownership and management**

---

## 18. Final Product Definition

### ROAD MANAGER

**Purpose:**

Allow authorized individuals or organizations to manage multiple Road.rw profiles without transferring ownership of those profiles.

### Main components:

- Managed Profiles
- Manager Dashboard
- Authorization Requests
- Granular Permissions
- Appointment Management
- Status Management
- Communication Permissions
- Activity/Audit History
- Access Revocation
- Owner/Manager separation
- Special protection rules for minors and protected users

### Core principle:

> **Manage on behalf of someone, without becoming the owner of their identity or profile.**
