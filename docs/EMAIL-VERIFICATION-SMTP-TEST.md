# Email Verification — SMTP Manual Verification

How to run the app locally, point it at a real Gmail inbox, and prove a live
verification email physically lands in a user's inbox in under two minutes.

## 1. Why a manual check is still worth doing

The automated test suite (`EmailVerificationServiceTest` + `EmailVerificationIntegrationTest`)
mocks `JavaMailSender`, so it proves the mail *path* runs and the OTP/code is
built and addressed correctly — but it cannot prove a physical mailbox receives
the message. That is what this procedure does.

## 2. Gmail App Password (one-time setup)

1. Sign in to the Gmail inbox you will send from (this is the `MAIL_USERNAME`).
2. Turn on **2-Step Verification** (required for App Passwords):
   `myaccount.google.com/security` → *2-Step Verification* → enable.
3. Create an App Password: `myaccount.google.com/security` → *App passwords*
   (or go directly to `https://myaccount.google.com/apppasswords`).
   - App: `Mail`, Device: `ROAD.rw dev`
   - Copy the 16-character password (e.g. `abcd efgh ijkl mnop`). Spaces are
     fine to keep — Java reads the placeholder env value unchanged.

## 3. Local run config

The app is fully env-driven. From `road-net-platform2/backend`:

```bash
MAIL_ENABLED=true \
MAIL_USERNAME=you@gmail.com \
MAIL_PASSWORD='abcd efgh ijkl mnop' \
SMTP_HOST=smtp.gmail.com \
SMTP_PORT=587 \
MAIL_SMTP_AUTH=true \
MAIL_SMTP_STARTTLS_ENABLE=true \
MAIL_SMTP_STARTTLS_REQUIRED=true \
mvn spring-boot:run
```

(Defaults already point at Gmail 587 + STARTTLS; only
`MAIL_ENABLED=true`, `MAIL_USERNAME`, `MAIL_PASSWORD` are strictly required.)

- Port: backend on `8080` (frontend `5173` if you run it).
- Log line to look for at startup: `Tomcat started on port 8080` — nothing mail
  related at boot; the SMTP connection is established lazily on first send.
- `MAIL_ENABLED` default is `false` → the *log-only* `[MAIL-DEV]` mode (prints
  the body to the console, sends nothing). You want `true` here.

## 4. Fire the quick-test endpoint

```bash
curl -s "http://localhost:8080/api/auth/send-test?email=you@gmail.com"
```

Expected success response:

```json
{"sent":true,"code":"123456","message":"Test code 123456 sent successfully to you@gmail.com"}
```

Then open `you@gmail.com` in a desktop browser or mobile app and confirm within
~10 seconds: sender **ROAD.rw** (`MAIL_FROM` keeps the username if unset),
subject **Admin test email: your ROAD.rw verification code**, body contains a
large **123 456** code block. Message-ID / headers in the source show
`Received: from smtp.gmail.com … ` lines — proof it physically transited Gmail.

## 5. Failure modes (and how they present)

| Situation | Result |
| --- | --- |
| `MAIL_ENABLED` unset/false | `{"sent":false,"message":"...disabled..."}` (and `[MAIL-DEV]` console log) |
| Wrong App Password | `MailAuthenticationException` in the backend log: `535-5.7.8 Username and Password not accepted` |
| App Password not (re)generated after 2FA | Same `535` error |
| Quota exceeded / delivery refused | `550` or `421` SMTP error in the log |
| Blank/empty `email` param | HTTP 500 `{"sent":false,"message":"..."}` |

If you see `535 … Username and Password not accepted`, re-check the App Password
(spaces are ok, but it must be generated for the same account as `MAIL_USERNAME`,
and that account must have 2-Step Verification ON).

## 6. Bonus: exercise the real signup OTP path

The same path the test suite covers — but against real Gmail:

```bash
curl -s -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"smtplive999","email":"you@gmail.com","password":"Passw0rd!123","confirmPassword":"Passw0rd!123","accountType":"INDIVIDUAL","displayName":"SMTP Live","dob":"1998-05-12","gender":"FEMALE","country":"Rwanda"}'
```

- Returns `201`, then within seconds you receive the **ROAD.rw verification
  code** email (this fires at registration, see `AuthService.register`).
- Submit the code: `POST /api/auth/verify-email` with `{"email":"you@gmail.com","code":"<code>"}`
  → `200` with a token and `"verified": true`; the code email can be sent again
  immediately (`POST /api/auth/verify-email/send` → `"sent": true`,
  `"resendAfterSeconds": 0`, `"ttlSeconds": 600`).

## 7. Automated suite reference

To run the tests that cover this path without touching Gmail:

```bash
mvn -o test -Dtest=EmailVerificationServiceTest,EmailVerificationIntegrationTest
```

Full backend suite (106 tests): `mvn -o test`