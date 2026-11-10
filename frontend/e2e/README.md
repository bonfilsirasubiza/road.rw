# End-to-end verification scripts

Real-browser checks (`puppeteer-core` + the system Chrome) used to verify
stakeholder fixes against running services. They are not a unit-test suite:
each one drives the real UI, hits the real API, and asserts on real responses.

Run them with the backend on `:8080` and the frontend dev server on `:5173`:

    cd frontend && node e2e/<script>.mjs [args]

| Script | What it proves |
| --- | --- |
| `rn-phase1-before.mjs` | Reproduces the original landing-CTA problem (bare `/register`, no remembered destination). |
| `rn-phase1-after.mjs` | Every reachable landing CTA prompts and remembers where the visitor was going. |
| `rn-phase1-login.mjs` | A member signing in from an experience's booking context returns to that same experience. |
| `rn-phase1-final.mjs` | Full anonymous journey: landing CTA -> register -> real emailed OTP -> six-step setup -> the exact intended page. Needs the OTP helper below. |
| `rn-wizard-full.mjs` | Drives all six setup steps for an existing account. |
| `rn-guard-regress.mjs` | A completed profile is still redirected away from `/setup`, and the guard flag does not stick. |
| `rn-incomplete-regress.mjs` | An incomplete profile is still routed into `/setup`. |
| `rn-phone-regress.mjs` | Selecting a country no longer writes a bogus phone number, and a real number is still accepted. |
| `rn-exp-tab.mjs` | Evidence for the `/experiences` route collision: the landing Experiences tab is unreachable. |

## OTP helper

`rn-phase1-final.mjs` needs the code the backend actually emailed. The code is
never stored in clear text (only `SHA-256(salt + ":" + code)`), so the helper
recovers it from the stored hash using the row's own salt. That also proves the
emailed code is the code that verifies.

    /tmp/rn-otp.py <target-email-or-phone>

Keep it outside the repository — it is a test-only tool that brute-forces a
one-million-value space and must never ship.
