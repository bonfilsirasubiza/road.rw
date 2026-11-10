# Seed Data Guide

The backend seeds demo data at startup so the app is immediately usable for
local development and demos. Seeding is **idempotent by group**: each seed
group checks for its own sentinel account(s) and only runs when they are
absent, so it never duplicates — and it can safely add new demo data into an
already-populated database (e.g. one filled by earlier manual testing).

Two seeders run in order on a fresh database:

| Order | Seeder | Seeds | Guarded by |
|-------|--------|-------|-----------|
| 1     | `config/DataSeeder.java` | 8 individual sample users | `users` table empty |
| 2     | `config/ProviderOrganizationSeeder.java` | Provider + Organization demo data | sentinel seed accounts per group |

All provider/organization seed accounts share the dev password `Password123!`.
`DataSeeder` users use `SeedPass123!`. Login via `POST /api/auth/login`.

---

## Provider & Organization demo accounts (password: `Password123!`)

### Individual clients (bookings / reviews)

Core clients:

| Email | Name | Country | Notes |
|-------|------|---------|-------|
| `camille.laurent@example.com` | Camille Laurent | France | Booked + reviewed Amara & Tomasz; filed a safety report |
| `noah.adeyemi@example.com` | Noah Adeyemi | Nigeria | Client |
| `priya.raghavan@example.com` | Priya Raghavan | India | Client |
| `mateo.almeida@example.com` | Mateo Almeida | Brazil | Client |
| `hana.kobayashi@example.com` | Hana Kobayashi | Japan | Client |

Extra clients (broader demographic spread):

| Email | Name | Country |
|-------|------|---------|
| `sofia.novak@example.com` | Sofia Novak | Czech Republic |
| `lucas.fernandez@example.com` | Lucas Fernandez | Spain |
| `amara.okeke@example.com` | Amara Okeke | Nigeria |
| `kenji.tanaka@example.com` | Kenji Tanaka | Japan |
| `emily.dubois@example.com` | Emily Dubois | France |
| `mohammed.haddad@example.com` | Mohammed Haddad | Egypt |
| `isabella.rossi@example.com` | Isabella Rossi | Italy |
| `david.kim@example.com` | David Kim | South Korea |
| `aisha.khan@example.com` | Aisha Khan | Pakistan |
| `peter.mueller@example.com` | Peter Müller | Germany |
| `emma.johnson@example.com` | Emma Johnson | Australia |
| `diego.martinez@example.com` | Diego Martinez | Mexico |

### Standalone Providers

| Email | Business | Category | Status | Listings | Notes |
|-------|----------|----------|--------|----------|-------|
| `amara.diallo@example.com` | Dakar Serenity Wellness | Wellness | `ACTIVE` | 2 LIVE | Completed/confirmed/pending bookings, reviews |
| `tomasz.nowak@example.com` | Krakow Heritage Walks | Travel | `ACTIVE` | 2 LIVE | Completed booking + review |
| `lena.fischer@example.com` | Berlin Illuminate Events | Events | `PENDING_VERIFICATION` | 1 PENDING_APPROVAL | Example of a not-yet-verified provider |
| `yin.mei@example.com` | Mai Thai Massage Atelier | Massage | `ACTIVE` | 2 LIVE | Completed booking + review |
| `gabrielle.rousseau@example.com` | Riviera Couples Atelier | Couple Experience | `ACTIVE` | 2 LIVE | Two couple bookings pending |
| `omar.salim@example.com` | Beirut Rooftop Socials | Social Activities | `SUSPENDED` | 1 (not live) | Demonstrates suspended state; on-behalf bookings blocked |
| `valeria.santos@example.com` | Pelorinho Histórico Walks | Cultural | `ACTIVE` | 1 LIVE | Completed booking + review |

### Organization: AfroSafari Experiences (`ACTIVE`)

| Role | Email | Scope |
|------|-------|-------|
| Owner | `idrissa.kone@example.com` | full roster (all 3 managed profiles) |
| Manager | `zoe.barrett@example.com` | full roster |
| Staff | `karim.benali@example.com` | scoped to **Atlas Desert Tours** only |

Managed profiles (headless users, no login):

| Managed profile | Category | Status |
|-----------------|----------|--------|
| Atlas Desert Tours | Travel | `ACTIVE` |
| Maghreb Culinary Nights | Events | `ACTIVE` |
| Sahara Cultural Encounters | Cultural | `ACTIVE` |

### Organization: Aurora Wellness Collective (`ACTIVE`)

| Role | Email | Scope |
|------|-------|-------|
| Owner | `aisha.mensah@example.com` | full roster |
| Manager | `kwesi.owusu@example.com` | full roster |

Managed profile:

| Managed profile | Category | Status |
|-----------------|----------|--------|
| Cape Coast Wellness | Wellness | `ACTIVE` |

### Organization: Jozi Culture Collective (`PENDING_VERIFICATION`)

| Role | Email |
|------|-------|
| Owner | `thabo.ndlovu@example.com` |

Not yet approved — no managed profiles until the org is verified.

Staff scope behavior: owner/manager see all of their org's profiles; a scoped
staff member sees only the profiles assigned to them and is rejected (403) for
any other profile. On-behalf bookings and listings follow the same scope.

---

## Existing Reference Accounts (from earlier work)

These pre-date the seeder and exist in the working `roadnet` database:

| Email | Password | Role |
|-------|----------|------|
| `admin@gmail.com` | `Admin@12345` | SUPER_ADMIN (see `config/AdminSeeder.java`) |
| `agency.owner@example.com` | `Password123!` | Org owner |
| `mgr@roadnet.org` | `Password123!` | Org manager |
| `scooper@roadnet.org` | `Password123!` | Scoped staff (scope=[3]) |
| `assignee@roadnet.org` | `Password123!` | Scoped staff (scope=[3,4]) |

---

## Notes

- Managed-profile users are headless: `password_hash = 'NO_LOGIN-MANAGED'`,
  they cannot log in (mirrors `OrganizationService.resolveManagedUser`).
- All seeded users are 18+ with a realistic `dob`.
- Category taxonomy is fixed and non-sexual: Wellness, Massage,
  Couple Experience, Events, Social Activities, Travel Experiences,
  Cultural Experiences.
- Internal admin stub header token: `X-Internal-Token: roadnet-internal-admin-secret`.