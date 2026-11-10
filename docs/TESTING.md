# Testing

## The one command

```bash
cd backend && mvn clean test
```

That is the whole business-logic suite. It boots the full Spring context against a
**real PostgreSQL container** (never H2) that is migrated by the real Flyway
scripts `V1..V26`, so tests run on the same schema production runs on.

Always use `clean`: a stale `target/test-classes` can produce spurious
`NoClassDefFoundError: ...$1` errors (a Mockito/ByteBuddy artifact of incremental
compilation), which a clean build removes.

Frontend unit tests are separate: `cd frontend && npm test`.

## Container prerequisites

Tests use Testcontainers with a pinned image (`postgres:18-alpine` — must be
>= 17 because `V1__baseline.sql` runs `SET transaction_timeout = 0`).

This host runs **rootless Podman**, not Docker. Two consequences, both already
handled in the repo:

1. The Docker-compatible API socket must be running. If tests report
   "Could not find a valid Docker environment", enable it:
   ```bash
   systemctl --user enable --now podman.socket
   ```
2. Ryuk (Testcontainers' cleanup container) cannot mount `/var/run/docker.sock`
   under rootless Podman, so it is disabled in
   `src/test/resources/testcontainers.properties` (`ryuk.disabled=true`).
   Containers are still stopped by Testcontainers' JVM shutdown hook.

## One-command acceptance run

Run the full automated acceptance (backend + frontend unit + production build):

```bash
DOCKER_HOST=unix:///run/user/1000/podman/podman.sock \
TESTCONTAINERS_RYUK_DISABLED=true \
bash scripts/acceptance.sh
```

`scripts/acceptance.sh` stops on the first failure and prints a per-phase
summary. Results are recorded in `docs/ACCEPTANCE-TEST-REPORT.md`; defects and
open questions in `docs/TEST-FINDINGS.md`.

Playwright (`frontend/e2e`, 20 specs) is **not** part of that script because it
needs a display/installed browser; run it separately once a browser is present:

```bash
cd frontend && PW_CHANNEL=chrome npx playwright test
```

## What the harness gives you

Everything lives in `backend/src/test/java/com/roadnet/support`:

| Class | Purpose |
|---|---|
| `AbstractIntegrationTest` | Base class. Boots the app, `MockMvc`, the shared container, a mocked `JavaMailSender`, and wires the helpers below. |
| `PostgresTestContainer` | The single PostgreSQL container shared by the whole JVM. |
| `MutableClock` | A `java.time.Clock` whose "now" the test controls; replaces the production `ClockConfig` bean. |
| `TestDataFactory` | Builds/persists valid entities with unique username/email. Injected as `data`. |
| `DbAssert` | Raw SQL assertions against committed rows. Injected as `db`. |
| `Concurrency` | Releases N tasks at the same instant to expose races. |

`AbstractIntegrationTest` also injects `mockMvc`, `objectMapper`, `jwtService`,
`clock`, `data`, `db`, and provides `tokenFor(user)` / `as(user)` for real JWT
authentication through the security filter chain.

`TestSupportConfiguration` supplies the test beans and is imported by the base
class; a single `@Primary MutableClock` bean also serves every `Clock` injection
point, which is how time-based logic becomes deterministic.

## Writing a test

```java
class WalletTopUpTest extends AbstractIntegrationTest {

    @Test
    void aTopUpCommitsAndCreditsTheWallet() throws Exception {
        User user = data.createUser();

        mockMvc.perform(post("/api/wallet/topup")
                        .with(as(user))
                        .contentType("application/json")
                        .content("{\"amount\":5000}"))
                .andExpect(status().isOk());

        assertThat(db.number("SELECT wallet_balance FROM users WHERE id = ?", user.getId()))
                .isEqualTo(5000L);
    }

    @Test
    void anExpiredCodeIsRejected() throws Exception {
        clock.advance(Duration.ofMinutes(11));   // no Thread.sleep
        // ...assert the expired path...
    }
}
```

## Determinism rules

- Never `Thread.sleep`. Move `clock` and assert the boundary.
- Assert the **committed** database state via `db`, not JPA's session cache.
- Prefer the real service + real migrations; mock only true external systems
  (SMTP, payment provider HTTP).

## Known environment behaviour

- Seeding is active in tests (`roadnet.seed.demo-enabled` is not overridden), so
  the container is populated with demo/reference data. Fixtures use unique keys,
  so they never collide with seed rows.
- `spring.jpa.hibernate.ddl-auto` is inherited (`update`); the intended
  hardening is to switch the test profile to `validate` so Flyway is the single
  schema authority. Tracked as a follow-up in `docs/LOGIC-RISK-REGISTER.md`.
