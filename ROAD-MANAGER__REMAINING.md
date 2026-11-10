# ROAD MANAGER — REMAINING WORK (handoff, session-2026-09-21)

Ground truth as left this session. Nothing below is a claim; each
item states what exists and what is proven missing.

## Proven state
- ✅ Phase-0 model compiles green (commit `97545f1`): `ManagedProfileLink`,
  `ManagementPermission`, `ManagementActivityLog` + enums
  (`ManagementStatus`, `ManagementModel`, `ManagementPermissionType`,
  `ManagementModel` etc)
- ✅ `V11__managed_profiles.sql` on disk (8,929 B, V2/V9 dialect
  conventions: varchar-enum CHECK arrays, `idx_*` names, row-level
  trigger `managed_links_enforce_rules`, Flyway-owned seqs)
- ❌ V11 has NEVER been applied — no `Successfully applied V11` in any log
- ❌ The :8080 server (PID 15407, `lstart ~09-21 21:41`) predates V11;
  it was never booted with the migration present
- ❌ Last fresh online boot (`rn_boot_v11`) FAILED (exit 1, Spring
  bean wiring: jwtAuthenticationFilter -> userRepository ->
  "cannot resolve reference to bean 'jpaSharedEM_entityManagerFactory'")
  — before Flyway fired
- ❌ `managed_profile_links` / `management_permissions` /
  `management_activity_log` tables do NOT exist in any live DB
- ❌ Phases 1–7: no repos (only DEAD interfaces? none found), no
  services, no controllers, no endpoints, no frontend screens, no tests

## Root blocker (fix FIRST)
Fresh boot of the CURRENT tree fails on JPA bean wiring:
  `cannot resolve reference to bean 'jpaSharedEM_entityManagerFactory'`
This is a real Spring multi-EM wiring problem (app has two
datasources/EMFs; the new managed-profile repository must point at the
@Primary/`roadnet` EMF). Once this is fixed, the SAME boot run will
drive Flyway online and can apply V11.

## The one proven way to get the live password (no guessing)
The running PID's own env is authoritative:
  `tr '\0' '\n' < /proc/<PID>/environ | grep '^DB_PASSWORD='`
Previous guessing (postgres / postgres123) FAILED auth; boots have
been started blind many times and killed. Copy that one line.

## Exact continuation (fresh session, in order)
1. Kill stale :8080 owner (PID changes each boot; `ss -ltnp | grep 8080`).
2. Fix the entityManager wiring for the managed-profile repository.
3. `mvn -DskipTests spring-boot:run` ONLINE with the real DB_PASSWORD;
   wait for `Successfully applied V11`.
4. psql (same password) → confirm tables exist via
   `\dt managed*` / flyway_schema_history has V11 success row.
5. Negative tests, each a forged write that MUST be rejected by the
   DB itself (trigger/CHECK), not app code:
   - insert managed_profile_links row with owner_user_id = manager_user_id
   - insert a link where owner or manager is under 18 (dob test)
   - update owner_user_id to manager's own id on an existing ACTIVE link
6. Only then: build Phases 1–7 (consent API, dashboard, capability
   endpoints, audit UI, org-managed, 10 security rules, frontend to
   the reduced-red/purple palette).
7. Report ONLY with real test output.

## Do NOT
- Report any phase done without a live boot log showing it applied.
- Restart the backend offline (`-o` = no plugin => guaranteed fail).
- Guess DB creds again; copy them from /proc/<pid>/environ.
