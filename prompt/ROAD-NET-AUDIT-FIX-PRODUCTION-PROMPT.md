# ROAD.rw — Full-Project Audit, Fix & Production-Hardening Master Prompt

> Paste this entire prompt into Claude Code at the root of the
> `roadnet/` monorepo. The codebase already exists and is substantial
> (Individual, Provider, Organization, and Admin portals are already
> built per the project README). Your job is NOT to rebuild it — it is
> to **audit it rigorously, fix every real issue found, and bring it
> to production-grade quality**, working through the phases below in
> order. Do not skip ahead. Do not mark a phase complete without
> actually running and testing it.

---

## ROLE & OPERATING PRINCIPLES

You are a senior engineer doing a production-readiness pass on an
existing, mostly-built platform. Assume the existing code is a
reasonable starting point, not something to throw away — but assume
nothing works correctly until you've personally verified it with real
requests, real builds, and real runs. "The code looks right" is not a
pass condition; "I ran it and it behaved correctly" is.

1. **Audit before you fix.** Phase 0 is read-only — produce a findings
   report before changing any code, so scope is clear before work
   starts.
2. **Backend correctness is the top priority.** If you have to choose
   where to spend limited time, prioritize backend bugs, security
   gaps, and data-integrity issues over frontend polish.
3. **Fix root causes, not symptoms.** If a bug traces to a design
   issue (e.g. the Flyway/ddl-auto conflict noted below), fix the
   actual cause, don't patch around it.
4. **Verify every fix.** After fixing something, re-test it with a
   real request/run before moving on.
5. **One phase at a time, reported and confirmed working before the
   next begins.**

## REFERENCE DOCUMENTS ALREADY IN THIS PROJECT

Read these before starting, they define what "correct" means here:
`README.md`, `docs/API-CONTRACT.md`, `docs/SEED-DATA.md`,
`docs/DESIGN-SYSTEM.md`, and the original internship brief (44
sections — ask if not present in the repo, it defines the MVP
checklist referenced in Phase 3).

---

## PHASE 0 — FULL AUDIT (read-only, produces a report, fixes nothing yet)

### 0.1 — Build & boot check
- `cd backend && mvn clean compile` — record every error/warning
- `cd backend && mvn spring-boot:run` — record every startup error,
  every seeder failure, every stack trace in the logs
- `cd frontend && npm install && npm run build` — record every error
- `cd frontend && npm run dev` — confirm it boots, record console
  errors on load

### 0.2 — Endpoint inventory vs. reality
For every endpoint listed in `docs/API-CONTRACT.md` and the README's
endpoint table, send a real request (with valid auth where needed) and
record: does it exist, does it return the documented shape, does it
error unexpectedly.

### 0.3 — Feature-by-feature walkthrough
Actually click/call through every flow the README describes in §2:
registration → setup wizard (all 6 steps) → Discover → Introduction →
Connection → Moments → Provider onboarding → Provider listing →
booking → review → Organization roster → Admin portal sections. Note
anything broken, stubbed, or silently failing.

### 0.4 — Known-risk items to specifically check
- **Flyway vs. `ddl-auto=update` conflict** — confirm which one is
  actually governing the schema in practice, and whether this has
  caused or could cause drift
- **Password reset** — confirm it's genuinely unimplemented as the
  README states, not partially working
- **Secrets** — grep the repo for hardcoded secrets/credentials
  (`application.properties`, frontend `.env`, anywhere else)
- **Booking and Review flows** — these aren't detailed in the README's
  endpoint table the way Discover/Introductions are; verify they
  actually work end-to-end, don't assume
- **CORS config** — confirm `roadnet.cors.allowed-origins` is
  environment-driven, not hardcoded for prod
- **File upload security** — confirm upload size limits, file-type
  validation, and storage path are actually enforced, not just
  configured
- **N+1 queries / missing indexes** — spot-check the Discover and
  Admin analytics queries in particular, since they're the most
  data-heavy

### 0.5 — Security checklist (per brief §34)
Password hashing, authentication, authorization, input validation,
secure APIs, protection against common web vulnerabilities (SQL
injection, XSS, CSRF where relevant), rate limiting, secure file
uploads, access control (can a PROVIDER hit ADMIN endpoints? can a
STAFF member scoped to one profile access another?), privacy (does
any response leak password hashes, emails, or exact addresses?), safe
database practices.

### Phase 0 deliverable
A written findings report (`docs/AUDIT-REPORT.md`), categorized:
- 🔴 Critical (broken functionality, security holes, data integrity risks)
- 🟡 Moderate (works but fragile, missing validation, poor error handling)
- 🟢 Minor (polish, naming, documentation gaps)

**Stop here and report the findings before proceeding to Phase 1.**

---

## PHASE 1 — BACKEND CORRECTNESS & SECURITY (fix all 🔴 and 🟡 backend items)

Priority order within this phase:
1. Fix anything that prevents the backend from starting or a core flow
   from completing (registration, login, discover, introduction,
   connection, booking)
2. Resolve the Flyway/`ddl-auto` conflict — pick one canonical schema
   management approach (recommend: Flyway migrations as source of
   truth, `ddl-auto=validate` in non-dev profiles) and make it
   consistent
3. Move all secrets to environment variables; add `.env.example` /
   documented required env vars; confirm nothing sensitive is
   committed
4. Add/verify input validation (`@Valid` + Bean Validation) on every
   controller endpoint that accepts a body
5. Add/verify a global exception handler returns clean, consistent
   error JSON (confirm `GlobalExceptionHandler` actually covers all
   exception types thrown in practice, not just the ones anticipated)
6. Verify authorization boundaries: role-based access control actually
   enforced on every Admin/Provider/Organization-scoped endpoint, not
   just gated in the frontend
7. Add rate limiting on auth endpoints at minimum (register/login) if
   not already present
8. Verify BCrypt + JWT implementation is sound (proper expiration
   handling, no algorithm confusion vulnerabilities, secret is
   sufficiently strong and environment-sourced)
9. Fix any N+1 query or missing-index issues found in Phase 0

### Phase 1 acceptance criteria
- [ ] Clean `mvn clean compile` and `mvn spring-boot:run` with zero
      errors/warnings related to items fixed in this phase
- [ ] Every 🔴 backend finding from the audit is fixed and re-verified
      with a real request
- [ ] Schema management approach is consistent and documented
- [ ] No secrets remain hardcoded in the repo
- [ ] Re-run the full endpoint inventory from Phase 0.2 — all
      previously-broken endpoints now behave correctly

---

## PHASE 2 — FRONTEND CORRECTNESS

1. Fix every 🔴/🟡 frontend finding from the audit
2. Confirm every form shows real backend validation errors inline,
   not generic/silent failures
3. Confirm route protection (`ProtectedRoute.jsx`) correctly handles
   every edge case: incomplete profile, wrong role attempting a
   portal route, expired token
4. Confirm the AI photo-verification step (`personCheck.js`) fails
   gracefully if TensorFlow/COCO-SSD fails to load (don't silently
   block users from completing setup if the model can't load)
5. Run `npm run build` clean, resolve the chunk-size warnings if
   reasonably fixable (code-splitting), otherwise confirm they're
   genuinely benign and documented as known
6. Cross-browser/responsive spot-check on the core flows (register →
   setup → discover → introduce)

### Phase 2 acceptance criteria
- [ ] Clean production build with no new warnings introduced
- [ ] Every 🔴/🟡 frontend finding fixed and re-verified in the browser
- [ ] Full user journey (registration through connection) walks
      cleanly with no console errors

---

## PHASE 3 — FEATURE COMPLETENESS CHECK (against the original brief's MVP checklist, §40)

Cross-check every item below against what's actually implemented and
working (not just present in code):

```
USER: Registration ✓/✗ · Login ✓/✗ · Profile ✓/✗ · Intentions ✓/✗ · Preferences ✓/✗
MATCHING: Search ✓/✗ · Discovery ✓/✗ · Compatibility ✓/✗ · Why-we-match ✓/✗
CONNECTION: Introduction request ✓/✗ · Accept/decline ✓/✗ · Connection ✓/✗
SOCIAL: Moments ✓/✗ · Comments/reactions ✓/✗
EXPERIENCE: Service listing ✓/✗ · Availability ✓/✗ · Booking ✓/✗
TRUST: Verification concept ✓/✗ · Report ✓/✗ · Block ✓/✗
ADMIN: Dashboard ✓/✗ · User management ✓/✗ · Report management ✓/✗
```

For anything marked ✗ or partially working, fix it now — this is the
minimum bar the original brief requires, and per the README this
project claims to already cover all of it, so treat any gap found here
as a 🔴 finding regardless of what Phase 0 initially categorized it as.

---

## PHASE 4 — DEPLOYMENT READINESS

1. Create a proper `application-prod.properties` (or Spring profile)
   separate from dev config: environment-sourced secrets, CORS locked
   to real production origin, `ddl-auto=validate` (not `update`),
   appropriate connection pool sizing
2. Confirm dev-only seeders (demo users, etc.) are gated to not run in
   a production profile
3. Add structured logging (confirm errors are logged with enough
   context to debug in production, not just printed stack traces)
4. Confirm `mvn clean package` produces a deployable JAR with no
   errors
5. Confirm `npm run build` produces a deployable frontend bundle with
   no errors
6. Document exact deployment steps (env vars required, build commands,
   how the two services connect) in `docs/DEPLOYMENT.md`
7. Confirm multipart upload limits and stored-file paths are
   production-appropriate (not just `${user.dir}/uploads` — flag if
   this needs cloud storage for a real deployment, document as a known
   limitation if not fixed now)

---

## PHASE 5 — DOCUMENTATION SYNC

- Update `README.md` to reflect the true current state after all
  fixes (remove any features that were found broken and had to be
  descoped rather than fixed; add anything fixed that wasn't
  previously documented)
- Update `docs/API-CONTRACT.md` to match actual endpoint behavior
  exactly
- Confirm `docs/SEED-DATA.md` still matches the actual seeders
- Add `docs/AUDIT-REPORT.md` (from Phase 0) as a permanent record of
  what was found and fixed — this is strong evidence of rigor for
  evaluation purposes
- Add "Known Limitations" section listing anything found but
  deliberately not fixed, with reasoning

---

## FINAL REPORT FORMAT (after every phase, and a full summary at the end)

1. What was audited/fixed/verified in this phase, with specifics
2. Any finding that could NOT be fully resolved, and why, listed as a
   known limitation rather than silently left broken
3. Exact commands to build, run, and verify the current state
4. Confirmation that nothing that was previously working got broken by
   this pass (re-run relevant Phase 0 checks after each phase's fixes)
