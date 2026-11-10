# ROAD.rw Admin Portal — Design System & Information Architecture

> **Purpose of this document:** A single source of truth that captures the *whole design* of the ROAD.rw Admin Portal. It is written to be machine-readable so that AI assistants and human designers can extend, refactor, or improve the UI consistently without breaking the established visual language, navigation, or permissions.

- Stack: **React 18 + Vite + Tailwind CSS + React Router v6 + lucide-react icons**
- Backend: Spring Boot 3 (REST), PostgreSQL
- Auth: JWT stored in `AuthContext`; routes guarded by `ProtectedRoute`
- Toast/feedback: `ToastContext` (toaster), `ConfirmModal` (destructive confirmations)

---

## 1. Visual Design Language

### 1.1 Dark Theme Palette (Tailwind tokens)

Every visual token lives in `frontend/tailwind.config.js`. **Never hardcode hex values in components** — always use these tokens.

| Token | Class | Hex | Usage |
|------|------|-----|-------|
| Page background | `bg-ink` | `#120C1E` | App background (body + input wells) |
| Deep well | `bg-ink-deep` | `#0D0916` | Darker footer / wells |
| Hover well | `bg-ink-800` | `#171025` | Hover background |
| Surface / card | `bg-ink-700` | `#1B1330` | Cards, menus, raised panels |
| Raised surface | `bg-ink-600` | `#241B3B` | Nested raised surfaces, hover wells |
| Border | `border-line` | `#2A2140` | Default border |
| Border soft | `border-line-soft` | `#33284E` | Hover border |
| Primary red | `text/bg-primary` | `#D43325` | Primary accent, active states, brand |
| Primary deep red | `primary-dark` | `#B0271D` | Secondary brand accent |
| Accent red | `accent` | `#E84A3D` | Secondary accent, charts |
| Success | `success` | `#22C55E` | Positive states |
| Warning | `warning` | `#F59E0B` | Warnings |
| Danger | `danger` | `#EF4444` | Errors / destructive |
| Info | `info` | `#3B82F6` | Informational |

### 1.2 Gradients & Shadows

- **Brand gradient:** `linear-gradient(135deg, #E84A3D 0%, #B0271D 100%)` → `.bg-brand-gradient`
- **Soft brand gradient:** translucent red wash → `.bg-brand-gradient-soft`
- **Card shadow:** `.shadow-card` = `0 1px 2px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.35)`
- **Glow:** `.shadow-glow` = `0 0 0 3px rgba(212,51,37,0.25)` (logo halo)
- **Typography:** Inter system font stack (`.font-sans`)

### 1.3 Shared Utility Classes (defined in `index.css` `@layer components`)

| Class | Purpose |
|------|---------|
| `.card` | Standard panel: `bg-ink-700 border border-line rounded-2xl shadow-card` |
| `.card-header` | Card top bar: flex, spaced, bottom border |
| `.btn-primary` | Primary button: brand-gradient background, rounded-xl, semibold |
| `.btn-ghost` | Ghost button: transparent, bordered, hover-raise |
| `.input-dark` | Dark themed input with pink focus ring |
| `.admin-scroll` | Custom slim scrollbars (thumb `#2A2140`) |

### 1.4 Scrollbars

`.admin-scroll` applies a custom 8px scrollbar (track transparent, thumb `#2A2140`, hover `#33284E`) on `<main>` and the sidebar nav.

---

## 2. Application Shell / Layout

File: `src/layouts/AdminLayout.jsx`

```
┌─────────────────────────────────────────────────────┐
│ Sidebar (232px)   │  Topbar (h-16, sticky)           │
│                   │                                  │
│  nav items        │  Main content (scrollable)       │
│  (role-filtered)  │   <Outlet />                     │
│                   │                                  │
│  footer (v0.1)    │                                  │
└─────────────────────────────────────────────────────┘
```

- `min-h-screen bg-ink flex` — split horizontal.
- **Sidebar:** fixed on mobile (overlay), static `232px` on `lg+`. Toggle via hamburger in Topbar.
- **Topbar:** `h-16`, sticky, translucent `bg-ink-700/60 backdrop-blur`, right side holds actions.
- **Main:** `flex-1 overflow-y-auto admin-scroll p-4 lg:p-6`.

The active page title shown in the Topbar is derived from the current route via `NAV_ITEMS` (`titleForPath` in AdminLayout and `Topbar`).

---

## 3. Header / Topbar

File: `src/components/Topbar.jsx` — props: `{ title, onMenuClick }`

| Element | Icon | Behaviour |
|--------|------|-----------|
| Mobile hamburger | `Menu` | Opens sidebar (`lg:hidden`) |
| Title | — | Current section name (white, semibold) |
| Date-range pill | `Calendar` + `ChevronDown` | Visual only (shows "Last 30 days") |
| Notifications | `Bell` + badge `3` | Visual only; pink badge count |
| Profile menu | `Avatar` + name/role + `ChevronDown` | Dropdown via `useClickOutside` |

**Profile dropdown items:**
- Header: user `displayName` + `email`
- **Settings** → `navigate('/admin/settings')` (icon `Settings`)
- **My account** → `navigate('/admin/system')` (icon `UserRound`)
- **Log out** → `logout()` + `navigate('/admin/login')` (icon `LogOut`, red on hover)

> **Note:** "Settings" points to `/admin/settings` which is a `COMING_SOON` route (currently a placeholder). "My account" points to `/admin/system` (the real System Settings page). Worth reconciling later.

---

## 4. Sidebar Navigation (Information Architecture)

File: `src/components/Sidebar.jsx` + `src/config/nav.js`

- `NavLink` active state → `bg-brand-gradient` text-white with a **white left indicator bar**.
- Items are filtered by the logged-in user's role via `navItemsForRole(role)`.
- **Logo:** pink-purple gradient rounded-xl tile with filled `Heart` icon + wordmark "ROAD**.NET**" + "ADMIN PORTAL" eyebrow.
- **Footer:** "ROAD.rw Admin v0.1" + copyright.

### 4.1 Full menu with links, sub-links & icons

> **Route access keys** are defined in `ROLE_ROUTES`. Send the flat list to the sidebar; **section grouping** is a recommended enhancement (see §9).

| # | Label | `path` (link) | Icon | Sub-links (nested route) |
|---|-------|---------------|------|--------------------------|
| 1 | Dashboard | `/admin/dashboard` | `LayoutDashboard` | — |
| 2 | Users | `/admin/users` | `Users` | **User detail** `/admin/users/:id` (dynamic card) |
| 3 | Profiles | `/admin/profiles` | `UserRound` | `profiles/active`, `profiles/media`, `profiles/verifications` |
| 4 | Matches & Connections | `/admin/connections` | `HeartHandshake` | `connections/abuse-queue` |
| 5 | Abuse Queue | `/admin/connections/abuse-queue` | `AlertTriangle` | — |
| 6 | Match Weights | `/admin/match-weights` | `SlidersHorizontal` | — |
| 7 | Spot Check | `/admin/spot-check` | `Crosshair` | — |
| 8 | Discovery & Search | `/admin/discovery` | `Globe2` | — |
| 9 | Moments | `/admin/moments` | `Sparkles` | — |
| 10 | Services & Listings | `/admin/listings` | `Briefcase` | `listings/providers`, `listings/categories` |
| 11 | Providers | `/admin/listings/providers` | `UsersRound` | — |
| 12 | Categories & Policy | `/admin/listings/categories` | `Tags` | — |
| 13 | Bookings | `/admin/bookings` | `CalendarCheck` | — |
| 14 | Payments | `/admin/payments` | `CreditCard` | — |
| 15 | Reviews | `/admin/reviews` | `Star` | — |
| 16 | Reports | `/admin/reports` | `BarChart3` | (Coming Soon) |
| 17 | Safety Center | `/admin/safety` | `ShieldAlert` | — |
| 18 | Compliance | `/admin/compliance` | `Fingerprint` | — |
| 19 | Organizations | `/admin/organizations` | `Building2` | — |
| 20 | Privacy & Data | `/admin/privacy` | `Lock` | — |
| 21 | Subscriptions | `/admin/subscriptions` | `Repeat` | — |
| 22 | Notifications | `/admin/notifications` | `Bell` | — |
| 23 | Content Management | `/admin/content` | `FileText` | — |
| 24 | Analytics | `/admin/analytics` | `PieChart` | — |
| 25 | System | `/admin/system` | `Wrench` | System Settings page |
| 26 | Admin Users | `/admin/admin-users` | `ShieldCheck` | — |
| 27 | Settings | `/admin/settings` | `Settings` | (Coming Soon) |

---

## 5. Roles & Permissions model

Defined in `src/config/roles.js` and `src/config/nav.js`. Backend enforces the same via `@PreAuthorize`.

### 5.1 Roles & labels

| Role enum | Label |
|-----------|-------|
| `SUPER_ADMIN` | Super Admin |
| `TRUST_SAFETY_MODERATOR` | Trust & Safety |
| `CONTENT_MODERATOR` | Content Moderator |
| `FINANCE_ADMIN` | Finance Admin |
| `SUPPORT_AGENT` | Support Agent |
| `ANALYST_READONLY` | Analyst (Read-only) |
| `USER` | Member (not a portal role) |

### 5.2 Route-level access matrix (`ROLE_ROUTES`)

> `SUPER_ADMIN` implicitly sees everything. Rows list the roles allowed per route key.

| Route key | Allowed roles |
|-----------|---------------|
| dashboard | all |
| users | SUPER_ADMIN, TRUST_SAFETY, CONTENT, SUPPORT, ANALYST |
| profiles | SUPER_ADMIN, TRUST_SAFETY, CONTENT, SUPPORT, ANALYST |
| connections | SUPER_ADMIN, TRUST_SAFETY, ANALYST |
| abuse-queue | SUPER_ADMIN, TRUST_SAFETY, CONTENT |
| match-weights | SUPER_ADMIN, TRUST_SAFETY |
| spot-check | SUPER_ADMIN, TRUST_SAFETY, ANALYST |
| discovery | SUPER_ADMIN, TRUST_SAFETY, CONTENT |
| moments | SUPER_ADMIN, TRUST_SAFETY, CONTENT |
| listings (+providers/+categories) | SUPER_ADMIN, CONTENT |
| bookings | SUPER_ADMIN, SUPPORT, FINANCE |
| payments | SUPER_ADMIN, FINANCE |
| reviews | SUPER_ADMIN, CONTENT, SUPPORT |
| reports | all |
| safety | SUPER_ADMIN, TRUST_SAFETY |
| compliance | SUPER_ADMIN, TRUST_SAFETY, CONTENT |
| organizations | SUPER_ADMIN, TRUST_SAFETY, CONTENT, SUPPORT |
| privacy | SUPER_ADMIN, TRUST_SAFETY |
| subscriptions | SUPER_ADMIN, FINANCE |
| notifications | SUPER_ADMIN, FINANCE |
| content | SUPER_ADMIN, CONTENT |
| analytics | SUPER_ADMIN, ANALYST |
| system | SUPER_ADMIN |
| admin-users | SUPER_ADMIN |
| settings | SUPER_ADMIN |

---

## 6. Shared Component Library

All primitives live in `src/components/` and follow the dark theme.

| Component | File | Description |
|-----------|------|-------------|
| `Avatar` | `Avatar.jsx` | Renders initials/avatar; sizes (sm/md/...) |
| `BarChart*` | `BarChart.jsx` | Bar chart (analytics) |
| `LineChart*` | `LineChart.jsx` | Line chart (analytics) |
| `DonutChart*` | `DonutChart.jsx` | Donut chart (analytics) |
| `KpiCard` | `KpiCard.jsx` | Stat card used on dashboards |
| `DataTable` | `DataTable.jsx` | Reusable data table |
| `Pagination` | `Pagination.jsx` | Table pagination controls |
| `StatusBadge` | `StatusBadge.jsx` | Colored status pill |
| `Modal` | `Modal.jsx` | Generic modal container |
| `ConfirmModal` | `ConfirmModal.jsx` | Confirm/destructive dialog |
| `Drawer` | `Drawer.jsx` | Slide-over panel |
| `EmptyState` | `EmptyState.jsx` | Empty content placeholder |
| `Skeleton` | `Skeleton.jsx` | Loading placeholder |
| `ProtectedRoute` | `ProtectedRoute.jsx` | Route guard (auth + role) |
| `RoadNetLogo` | `RoadNetLogo.jsx` | Brand logo |
| `Sidebar` | `Sidebar.jsx` | Left nav |
| `Topbar` | `Topbar.jsx` | Header |

**Contexts:** `AuthContext` (user, role, login, logout, token), `ToastContext` (toaster notifications), plus custom hook `useClickOutside`.

---

## 7. Routes (React Router, `src/App.jsx`)

All admin routes are children of `/admin`, wrapped in `ProtectedRoute` → `AdminLayout`.

| Path | Element | Notes |
|------|---------|-------|
| `/` | Landing | Public marketing page |
| `/admin/login` | AdminLogin | Admin auth screen |
| `/admin` | → redirect to `/admin/dashboard` | |
| `/admin/dashboard` | Dashboard | Home |
| `/admin/users` | Users | User list/management |
| `/admin/users/:id` | UserDetail | User detail page |
| `/admin/organizations` | Organizations | Org management |
| `/admin/compliance` | Compliance | Compliance center |
| `/admin/profiles` | PendingApprovals | Profile approval queue |
| `/admin/profiles/active` | ActiveProfiles | Active profiles |
| `/admin/profiles/media` | MediaModerationQueue | Media moderation |
| `/admin/profiles/verifications` | VerificationManagement | Verification mgmt |
| `/admin/connections` | MatchesConnections | Matches/connections |
| `/admin/connections/abuse-queue` | IntroductionsAbuseQueue | Abuse queue |
| `/admin/match-weights` | MatchWeights | Matching weights |
| `/admin/spot-check` | SpotCheck | Manual spot-checking |
| `/admin/discovery` | DiscoveryConfig | Discovery/search config |
| `/admin/moments` | MomentsModeration | Moments moderation |
| `/admin/listings` | ProviderListings | Marketplace listings |
| `/admin/listings/providers` | ProvidersPage | Providers |
| `/admin/listings/categories` | CategoryPolicyPage | Categories & policy |
| `/admin/bookings` | BookingsOverview | Bookings |
| `/admin/payments` | PaymentsPage | Payments/transactions |
| `/admin/reviews` | ReviewsPage | Reviews & ratings |
| `/admin/safety` | SafetyCenter | Trust & safety |
| `/admin/privacy` | PrivacyGovernance | Privacy & data |
| `/admin/subscriptions` | SubscriptionsPage | Subscriptions |
| `/admin/notifications` | NotificationsPage | Notifications |
| `/admin/content` | ContentManagementPage | Content CMS |
| `/admin/analytics` | Analytics | Analytics & reporting |
| `/admin/admin-users` | AdminUsers | Admin accounts, permission matrix, audit log |
| `/admin/system` | SystemSettings | System & security settings |
| `/admin/reports` | ComingSoon | Placeholder |
| `/admin/settings` | ComingSoon | Placeholder |
| `*` | → redirect to `/` | 404 fallback |

### 7.1 Page structure conventions

Admin pages follow a consistent card-based layout:
1. **Page header** (title + primary action button `.btn-primary` / `.btn-ghost`).
2. **Toolbar** card with search input + filters (dropdowns) + optional export.
3. **Content** card (table / KPI grid / charts).
4. **Pagination** and **EmptyState** when no data.
5. Destructive actions open `ConfirmModal`; success feedback via `ToastContext`.

---

## 8. Page-by-Page Content Reference

### 8.1 Dashboard (`pages/admin/Dashboard.jsx`)
- KPI stat cards (`KpiCard`), trend charts, recent activity feed, quick links to key modules.

### 8.2 Users (`pages/admin/Users.jsx`) + UserDetail (`UserDetail.jsx`)
- Searchable/filterable user table; columns: avatar+name, email, role (`StatusBadge`/role label), status, joined.
- `:id` detail card with profile info, account actions, audit/history.

### 8.3 Admin Users (Part 12 — `pages/admin/AdminUsers.jsx`)
Three-tab workspace:
1. **Admin Accounts** — table w/ search + role filter; actions: add / edit / delete (ConfirmModal).
2. **Permission Matrix** — roles × modules CRUD checkboxes (users, safety, system, content, finance, analytics).
3. **Audit Log** — filters (admin, action, entity), pagination, CSV export.
APIs: `listRoles/createRole/updateRole/deleteRole`, `listAdminUsers/createAdminUser/updateAdminUser/deleteAdminUser`, `getAuditLog`.

### 8.4 System Settings (Part 12 — `pages/admin/SystemSettings.jsx`)
- **Sub-nav:** General / Moderation / Email / Payment / Notifications / Integrations.
- **General panel:** rate limits, upload policy, age-gate toggle.
- **System Status** card (right column), **Feature Flags** list, **Security Events** list, **Integrations** management (add/edit/delete via modal + confirm).
APIs: `getAuditLog`, security settings, event log, integrations, feature flags, age gate, system summary.

### 8.5 Analytics (Part 11 — `pages/admin/Analytics.jsx`) + AdminAnalyticsController
- KPI cards, line/bar/donut charts, top-performing lists, region/cohort breakdowns, export.

### 8.6 Other modules (built in parallel and present)
- **Profiles:** approval queue, active profiles, media moderation, verification management.
- **Connections:** matches/connections, introductions abuse queue.
- **Matching:** match weights editor, spot check.
- **Marketplace:** provider listings, providers, categories & policy.
- **Bookings / Payments / Reviews / Subscriptions / Notifications.**
- **Trust & Safety / Compliance / Privacy.**
- **Content:** CMS page.

---

## 9. Improvement Recommendations (for AI / designer support)

For a "professional" finish, the highest-impact, lowest-risk upgrades:

1. **Group the sidebar into sections** with headings — e.g.
   - *Overview:* Dashboard, Analytics, Reports
   - *People:* Users, Profiles, Organizations
   - *Engagement:* Connections, Matching, Moments, Discovery
   - *Commerce:* Listings, Bookings, Payments, Reviews, Subscriptions
   - *Trust:* Safety, Compliance, Privacy
   - *Administration:* Notifications, Content, System, Admin Users, Settings
   Use `<optgroup>`-style separators with muted uppercase labels, still role-filtered.
2. **Nested/expandable sub-links** in the sidebar: show child links only when the parent is active/expanded (e.g. Profiles → Active/Media/Verifications; Listings → Providers/Categories; Connections → Abuse Queue). Add chevron rotation.
3. **Implement the Topbar "Settings" link** to a real route (it currently points to ComingSoon), and unify "My account" vs System.
4. **Breadcrumbs** in the Topbar under the title for multi-level pages (Users › Profile detail).
5. **Wire the date-range picker + notifications** (currently visual-only) to real data.
6. **Empty/mock charts guard:** ensure every page has an `EmptyState` for no data.
7. **Consistent table action menu** (⋮ overflow) rather than inline buttons on dense tables.
8. **Keyboard a11y:** focus-visible rings on all icon-only buttons (Topbar hamburger, bell, profile).
9. **Validate every nav link** resolves to a non-`ComingSoon` route for SUPER_ADMIN.

---

## 10. Conventions to follow when extending

- **Never introduce new hex colors** — reuse Tailwind tokens (`ink`, `line`, `primary`, `accent`, semantic colors).
- **Buttons:** `.btn-primary` (primary actions), `.btn-ghost` (secondary), danger = red variant.
- **Surface layering:** page `bg-ink` → cards `bg-ink-700` → raised `bg-ink-600` → wells `bg-ink-800`.
- **Icons:** always from `lucide-react`; keep 18–20px in nav, 16px in buttons/menus.
- **Feedback:** use `ToastContext` for success/error, `ConfirmModal` for destructive confirms, `Skeleton` for loading, `EmptyState` for no data, `StatusBadge` for statuses.
- **Responsiveness:** sidebar collapses under `lg` with hamburger; tables must support horizontal scroll or `overflow-x-auto` with `.admin-scroll`.
- **Access control:** add new routes to `App.jsx` and the matching access key in `ROLE_ROUTES`; **both** `navItemsForRole` (sidebar) and backend `@PreAuthorize` must agree.
