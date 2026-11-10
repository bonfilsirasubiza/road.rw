# ROAD.rw — Hands-On Verification Checklist (Copy-Paste Ready)

Run each section in order. Mark ✅ when it works, ❌ with error details when it fails.

---

## 0. START SERVERS

```bash
# Terminal 1 - Backend
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-25.0.4.101-hotspot"
cmd /c "mvn -B spring-boot:run"

# Terminal 2 - Frontend
cd frontend
cmd /c "npm run dev"

# Terminal 3 - Stripe Webhook (for payment tests)
stripe listen --forward-to localhost:8080/api/payments/webhook
# Copy the whsec_... secret to backend .env or export STRIPE_WEBHOOK_SECRET=...
```

**Verify:** Backend at `http://localhost:8080`, Frontend at `http://localhost:5173`

---

## 1. REGISTER TWO USERS (Browser A + Browser B)

| Browser | Action | Credentials |
|---------|--------|-------------|
| A (normal) | Register → Complete 6-step wizard | `userA@test.com` / `Pass123!` |
| B (incognito) | Register → Complete wizard | `userB@test.com` / `Pass123!` |

**Verify:** Both land on dashboard, see profile avatar.

---

## 2. MONEY — PAYMENTS (requires Stripe keys)

### 2.1 Create Wallet Top-Up Intent
```bash
# Get token first (login via API)
TOKEN_A=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"userA@test.com","password":"Pass123!"}' | jq -r .token)

# Create RWF top-up intent
curl -X POST http://localhost:8080/api/payments/intents \
  -H "Authorization: Bearer $TOKEN_A" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-001" \
  -d '{"amount":5000,"currency":"RWF","purpose":"WALLET_TOPUP"}'
```
✅ **Expect:** 201 with `clientSecret`, `purpose:"WALLET_TOPUP"`

### 2.2 Duplicate Idempotency Key → 409
```bash
curl -X POST http://localhost:8080/api/payments/intents \
  -H "Authorization: Bearer $TOKEN_A" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-001" \
  -d '{"amount":5000,"currency":"RWF","purpose":"WALLET_TOPUP"}'
```
✅ **Expect:** 409 Conflict

### 2.3 USD Wallet Top-Up → 400
```bash
curl -X POST http://localhost:8080/api/payments/intents \
  -H "Authorization: Bearer $TOKEN_A" \
  -H "Content-Type: application/json" \
  -d '{"amount":1000,"currency":"USD","purpose":"WALLET_TOPUP"}'
```
✅ **Expect:** 400 "WALLET_TOPUP only allowed in RWF"

### 2.4 Confirm Payment (use Stripe test card)
1. Open frontend → Settings → Wallet → "Top Up"
2. Enter 5000 RWF → Pay
3. Card: `4242 4242 4242 4242` | 12/34 | 123 | ZIP 12345
✅ **Expect:** Success toast, wallet balance +5000 RWF

### 2.5 Provider Payout (as provider user)
```bash
# Register/login as provider first, then:
TOKEN_PROV=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"provider@test.com","password":"Pass123!"}' | jq -r .token)

curl -X POST http://localhost:8080/api/provider/earnings/payout \
  -H "Authorization: Bearer $TOKEN_PROV" \
  -H "Content-Type: application/json" \
  -d '{"amount":2000,"currency":"RWF"}'
```
✅ **Expect:** 201 with `providerPayoutId`, status `PAID` or `PENDING`

### 2.6 Admin Payment Status
```bash
# Login as admin
TOKEN_ADMIN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"Admin123!"}' | jq -r .token)

curl -H "Authorization: Bearer $TOKEN_ADMIN" \
  http://localhost:8080/api/admin/payments/status
```
✅ **Expect:** `{"configured":true,"provider":"stripe"}`

### 2.7 Webhook Idempotency
```bash
# Trigger same event twice via Stripe CLI
stripe trigger payment_intent.succeeded
stripe trigger payment_intent.succeeded
# Check DB: only ONE payment_events row for that Stripe event ID
```
✅ **Expect:** No duplicate processing

---

## 3. TRUST — COMMUNITY TRUST SCORE

### 3.1 Admin Grant Trust
```bash
curl -X POST http://localhost:8080/api/admin/trust/grant \
  -H "Authorization: Bearer $TOKEN_ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"targetUserId":2,"reason":"Excellent community member"}'
```
✅ **Expect:** 200, user 2 tier → `COMMUNITY_TRUSTED`

### 3.2 User Views Own Score
```bash
curl -H "Authorization: Bearer $TOKEN_A" \
  http://localhost:8080/api/trust/my-score
```
✅ **Expect:** JSON with `score` (0-100), `tier`, `factors` object (7 keys)

### 3.3 User Views History
```bash
curl -H "Authorization: Bearer $TOKEN_A" \
  http://localhost:8080/api/trust/my-history
```
✅ **Expect:** Array of grant/revoke events with `action`, `reason`, `previousTier`, `newTier`, `createdAt`

### 3.4 Admin Revoke Trust
```bash
curl -X POST http://localhost:8080/api/admin/trust/revoke \
  -H "Authorization: Bearer $TOKEN_ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"targetUserId":2,"reason":"Policy violation"}'
```
✅ **Expect:** 200, tier downgraded

### 3.5 Frontend Trust Panel
1. Open `http://localhost:5173/settings` as User A
2. Scroll to **Community Trust Score** section
✅ **Verify:** Circular progress (score), tier badge, 7 factor bars with values, history list

---

## 4. GDPR — EXPORT & ERASE

### 4.1 Export Data
```bash
curl -H "Authorization: Bearer $TOKEN_A" \
  http://localhost:8080/api/privacy/export | jq .
```
✅ **Expect:** JSON with `profile`, `transactions[]`, `walletLedger[]`, `trustEvents[]` — no passwords/tokens

### 4.2 Erase Account
```bash
curl -X POST http://localhost:8080/api/privacy/erase \
  -H "Authorization: Bearer $TOKEN_A"
```
✅ **Expect:** 200 OK

### 4.3 Verify Erasure
```bash
# Try login with erased account
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"userA@test.com","password":"Pass123!"}'
```
✅ **Expect:** 401 / error (account deleted)

### 4.4 DB Check
```sql
SELECT user_status, email, display_name, token_version 
FROM users WHERE email LIKE 'deleted_%';
```
✅ **Expect:** `user_status='DELETED'`, email=`deleted_<id>@roadnet.local`, display_name=`Deleted User`, token_version incremented

---

## 5. SECURITY — UPLOAD VALIDATION

### 5.1 HTML Polyglot as JPEG (Profile)
```bash
# Create fake JPEG with HTML content
echo '<html><script>alert(1)</script></html>' > evil.jpg

curl -X POST http://localhost:8080/api/me/profile-image \
  -H "Authorization: Bearer $TOKEN_A" \
  -F "file=@evil.jpg;type=image/jpeg"
```
✅ **Expect:** 400 "File content does not match its declared image type"

### 5.2 Real JPEG (Profile)
```bash
# Create minimal valid JPEG
echo -ne '\xFF\xD8\xFF\xE0\x00\x10\x4A\x46\x49\x46' > real.jpg

curl -X POST http://localhost:8080/api/me/profile-image \
  -H "Authorization: Bearer $TOKEN_A" \
  -F "file=@real.jpg;type=image/jpeg"
```
✅ **Expect:** 200 with image URL

### 5.3 PDF Magic Bytes (Chat Attachment)
```bash
echo -ne '%PDF-1.7' > test.pdf

# First create a connection between userA and userB, get connectionId
curl -X POST "http://localhost:8080/api/chat/$CONN_ID/attachments" \
  -H "Authorization: Bearer $TOKEN_A" \
  -F "file=@test.pdf;type=application/pdf"
```
✅ **Expect:** 200 with attachment URL

### 5.4 JS File as PDF (Chat)
```bash
echo 'console.log("evil")' > evil.pdf

curl -X POST "http://localhost:8080/api/chat/$CONN_ID/attachments" \
  -H "Authorization: Bearer $TOKEN_A" \
  -F "file=@evil.pdf;type=application/pdf"
```
✅ **Expect:** 400 "File content does not match its declared type"

### 5.5 MP4 (ftyp box)
```bash
echo -ne '\x00\x00\x00\x20\x66\x74\x79\x70' > test.mp4

curl -X POST "http://localhost:8080/api/chat/$CONN_ID/attachments" \
  -H "Authorization: Bearer $TOKEN_A" \
  -F "file=@test.mp4;type=video/mp4"
```
✅ **Expect:** 200

### 5.6 Security Headers
```bash
curl -I http://localhost:8080/api/me
```
✅ **Verify:**
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
```

### 5.7 WebSocket Rejects DELETED User
1. Login as erased user (will fail) → get token
2. Open browser DevTools → Network → WS
3. Try connect to `ws://localhost:8080/ws`
✅ **Expect:** Connection refused / 403 handshake

---

## 6. MARKET — EVENT SPONSORSHIP

### 6.1 List Sponsors (Admin)
```bash
curl -H "Authorization: Bearer $TOKEN_ADMIN" \
  http://localhost:8080/api/admin/rewards/sponsors
```
✅ **Expect:** Array of organizations

### 6.2 Assign Sponsor to Event
```bash
curl -X POST http://localhost:8080/api/admin/rewards/events/1/sponsor \
  -H "Authorization: Bearer $TOKEN_ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"sponsorId":5,"sponsorLevel":"TITLE"}'
```
✅ **Expect:** 200 with event including `sponsor:{id:5,businessName:"..."}`, `sponsorLevel:"TITLE"`

### 6.3 Frontend Events Page
1. Open `http://localhost:5173/rewards/events`
2. Find event with sponsor
✅ **Verify:** Amber badge "Sponsored by {Org} · TITLE"

### 6.4 Admin Rewards Page
1. Open `http://localhost:5173/admin/rewards` as admin
2. Events table: sponsored rows show badge + trash icon
3. Click trash → sponsor removed
4. Click "+" on unsponsored → modal → select org + level → Assign
✅ **Verify:** Row updates in real-time

---

## 7. MOBILE / PWA

### 7.1 Manifest
1. Chrome DevTools → Application → Manifest
✅ **Verify:** name, short_name, icons (192/512), theme_color `#1a1a2e`, display `standalone`

### 7.2 Service Worker Offline
1. DevTools → Application → Service Workers → Check "Offline"
2. Reload page
✅ **Verify:** Page loads (navigation cached), API calls fail gracefully

### 7.3 Install Prompt
1. Mobile Chrome or Desktop Chrome → `⋮` → "Install Road.rw"
✅ **Verify:** Installs as standalone app, opens without browser chrome

---

## 8. i18n — LANGUAGE SWITCHING

### 8.1 Settings Page Language Selector
1. Open `http://localhost:5173/settings`
2. Find **Language** section in Appearance card
3. Click dropdown → select **Français**
✅ **Verify:** All Settings text switches to French instantly

### 8.2 Persistence
1. Refresh page (F5)
✅ **Verify:** Still French

### 8.3 Kinyarwanda
1. Select **Ikinyarwanda**
✅ **Verify:** UI switches to Kinyarwanda

### 8.4 Check Key Translations
| Key | English | French | Kinyarwanda |
|-----|---------|--------|-------------|
| `nav.settings` | Settings | Paramètres | Mipangano |
| `trust.trustScore` | Trust Score | Score de confiance | Amanota y'Ukwizera |
| `errors.paymentNotConfigured` | Payments not configured... | Paiements non configurés... | Kwishyura ntabwo byiteguriwe... |

---

## 9. AUTOMATED TESTS (CI Gate)

```bash
# Backend
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-25.0.4.101-hotspot"
cmd /c "mvn -B test -Dtest=FileValidationServiceTest,StripePaymentProviderTest,PaymentGatewayServiceTest,AccountTrustServiceTest,OtpServiceTest,MailServiceTest -DfailIfNoTests=false"
```
✅ **Expect:** `Tests run: 30, Failures: 0, Errors: 0, Skipped: 0` + `BUILD SUCCESS`

```bash
# Frontend
cd frontend
cmd /c "npm run build"
```
✅ **Expect:** `✓ built in Xs` (chunk size warning OK)

---

## 10. QUICK SMOKE TEST (5 min)

| Flow | Steps | ✅/❌ |
|------|-------|------|
| Register → Setup → Discover | Browser A: register, complete wizard, open Discover, see User B | |
| Intro → Connection | Browser A: send intro to B → Browser B: accept → both see connection `RD-2026-XXXX` | |
| Provider Booking | Browser B (provider): create listing → Browser A: book → B: confirm → A: mark complete → review | |
| Moments | Browser A: post moment → Browser B: like + comment | |

---

## RECORD RESULTS

```
Date: ___________  Tester: ___________

MONEY:      ☐ Pass  ☐ Fail  Notes: _______________
TRUST:      ☐ Pass  ☐ Fail  Notes: _______________
GDPR:       ☐ Pass  ☐ Fail  Notes: _______________
SECURITY:   ☐ Pass  ☐ Fail  Notes: _______________
MARKET:     ☐ Pass  ☐ Fail  Notes: _______________
PWA:        ☐ Pass  ☐ Fail  Notes: _______________
i18n:       ☐ Pass  ☐ Fail  Notes: _______________
AUTO TESTS: ☐ Pass  ☐ Fail  Notes: _______________
SMOKE:      ☐ Pass  ☐ Fail  Notes: _______________

OVERALL:    ☐ Ready for Staging  ☐ Blockers Found
```

---

## COMMON ISSUES & FIXES

| Symptom | Cause | Fix |
|---------|-------|-----|
| 503 "Payments not configured" | Missing Stripe keys | Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` in backend `.env` |
| Webhook 400 | Wrong signature | Use `stripe listen` output secret; ensure raw body parsing |
| Magic-byte 400 on valid file | File too small (<16 bytes) | Use real file or proper magic bytes |
| Language not switching | `i18n` not loaded | Check `main.jsx` has `I18nextProvider`; console for missing keys |
| Trust panel empty | No trust events yet | Run grant trust (3.1) first |
| Admin 403 | Wrong role | User must have `SUPER_ADMIN` or `TRUST_SAFETY_MODERATOR` |

---

*Keep this file open while testing. Check off each ✅ as you go.*