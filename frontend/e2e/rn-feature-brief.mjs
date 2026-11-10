/**
 * Feature-by-feature verification for the 6-area Road.rw brief.
 *
 * Everything runs against the live stack (backend :8080, dev frontend :5173,
 * real Postgres) in the real browser. Sections:
 *
 *   1. Discover profile UI      — wealth / generosity / gentleman signals on
 *                                 cards + the reputation block in "Why this
 *                                 match" (the intro container).
 *   2. Messaging limit          — 10 free messages per day (midnight UTC
 *                                 reset): composer lock, disabled
 *                                 voice/attachment controls, the upgrade gate
 *                                 modal, and the server's 429.
 *   3. Experience/Marketplace    — shared PageShell/PageHeader chrome on both.
 *   4. Rewards transparency      — earn/track/redeem explainer + live ledger.
 *   5. Profile & ?ref= routing   — /member/:id deep link, link-code capture,
 *                                 referrer metadata and automatic apply.
 *   6. Road Manager              — the panel loads with no 5xx / page errors.
 *
 * State the run changes is restored at the end (tier, allowance, test
 * messages, referral link) so re-runs start from the same place.
 */
import puppeteer from 'puppeteer-core'
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { openSession, getToken } from './_session.mjs'

const APP = 'http://localhost:5173'
const API = 'http://localhost:8080'
const SHOTS = '/tmp/rn-shots'
mkdirSync(SHOTS, { recursive: true })

const MEMBER_EMAIL = 'rnlikeriqbzs@example.com'
const MEMBER_PW = 'Test@12345'
const DISCOVER_EMAIL = 'phase1test@example.com'
const DISCOVER_PW = 'Test@12345'
const ADMIN_EMAIL = 'admin@gmail.com'
const ADMIN_PW = 'Admin@12345'
const REFERRER_CODE = 'ROAD7002' // seeded showcase code (user 1)

let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }
const OK = (c, l, d = '') => (c ? PASS(`${l}${d ? ` -- ${d}` : ''}`) : FAIL(`${l}${d ? ` -- ${d}` : ''}`))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sql = (q) => execSync(`psql -h localhost -U postgres -d roadnet_platform2 -tA -c "${q}"`, {
  env: { ...process.env, PGPASSWORD: 'postgres123' }, encoding: 'utf-8',
}).trim()
const text = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))
const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png` }).then(() => console.log(`   [shot] ${SHOTS}/${name}.png`))

/** Chrome occasionally reports ERR_INSUFFICIENT_RESOURCES under load (another
 *  agent's browser run, tight FD limits) — that is not a product failure, so
 *  the session is opened twice before giving up. */
const signIn = async (email, pw) => {
  try { await openSession(page, email, pw, sleep) } catch (e) {
    console.log(`   [retry] session open failed: ${String(e).slice(0, 90)}`)
    await sleep(3000)
    await openSession(page, email, pw, sleep)
  }
}

/** Navigation retried once — the dev server and the backend both get busy
 *  (rebuilds, a concurrent agent's runs) and a 30s timeout there says nothing
 *  about the feature under test. */
const nav = async (url) => {
  try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }) } catch (e) {
    console.log(`   [retry] navigation failed: ${String(e).slice(0, 80)}`)
    await sleep(4000)
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  }
}

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 200)))
const badResponses = []
page.on('response', (r) => { if (r.status() >= 500) badResponses.push(`${r.status()} ${r.url()}`) })
const apiBad = []
page.on('response', (r) => {
  if (r.status() >= 400 && r.url().includes('/api/')) apiBad.push(`${r.status()} ${r.url().replace(APP, '')}`)
})

const call = async (path, method = 'GET', body, token) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  })
  const t = await res.text()
  let j = null; try { j = JSON.parse(t) } catch { /* raw */ }
  return { status: res.status, body: j ?? t }
}

const refInfo = await call(`/api/public/referral/${REFERRER_CODE}`)
console.log(`referrer ${REFERRER_CODE} -> ${JSON.stringify(refInfo.body)}`)

// ─── 5a. ?ref= capture on a logged-out visit ────────────────────────────────
console.log('\n── 5a. link-code capture (anonymous) ─────────────────────')
await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded' })
await page.evaluate(() => localStorage.clear())
await nav(`${APP}/?ref=${REFERRER_CODE}`)
// The bridge strips the param with a replace-navigation; poll for it rather
// than sleeping a fixed time, so a slow dev-server load cannot be mistaken for
// a missing capture.
const stripped = await page.waitForFunction(() => !location.search.includes('ref='), { timeout: 15000 })
  .then(() => true).catch(() => false)
OK(stripped, 'the ?ref= parameter is stripped from the address bar', page.url().replace(APP, ''))
const storedCode = await page.evaluate(() => localStorage.getItem('roadnet_ref_code'))
OK(storedCode === REFERRER_CODE, 'the code is captured for the sign-up hop', `stored=${storedCode}`)
const banner = await page.evaluate(() => {
  const el = document.querySelector('aside[aria-label="Invite link"]')
  return el ? el.innerText.replace(/\s+/g, ' ').trim() : null
})
OK(!!banner && /Invited to Road\.net/i.test(banner), 'invite banner is shown to the visitor', (banner || '(none)').slice(0, 140))
OK(!!banner && refInfo.body?.displayName && banner.includes(refInfo.body.displayName),
  'the banner carries the referrer metadata', refInfo.body?.displayName || '?')
await shot('ref-capture')

// ─── 5b. automatic apply once a session exists ──────────────────────────────
console.log('\n── 5b. link-code auto-apply (signed in) ───────────────────')
sql('update users set referred_by_id = null where id = 364')
// The anonymous capture from 5a is still in storage; drop it so the apply below
// is driven by the code this section sets, not by leftover state.
await page.evaluate(() => localStorage.removeItem('roadnet_ref_code'))
const memberToken = await getToken(MEMBER_EMAIL, MEMBER_PW)
const adminToken = await getToken(ADMIN_EMAIL, ADMIN_PW)
await signIn(MEMBER_EMAIL, MEMBER_PW)
await page.evaluate((code) => localStorage.setItem('roadnet_ref_code', code), REFERRER_CODE)
// Reload and *stay* on this page: the apply runs when the session resolves on
// the new load, and nothing navigates away afterwards, so the success toast is
// still on screen while it is being read.
await nav(`${APP}/`)
// The apply fires as soon as the session resolves; poll rather than read once,
// so a slow /api/me cannot push the toast past the moment we look for it.
let toastHit = null
for (let i = 0; i < 20 && !toastHit; i++) {
  const m = (await text()).match(/Invite linked[^.]{0,90}/)
  if (m) toastHit = m[0]
  else await sleep(500)
}
OK(!!toastHit, 'the invite is applied automatically after sign-in', toastHit || '(no toast)')
if (!toastHit) {
  const live = await page.evaluate(() =>
    [...document.querySelectorAll('[role="status"]')].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' || '))
  console.log(`   [debug] live status elements: ${live || '(none)'}`)
}
const referrerId = sql('select referred_by_id from users where id = 364')
OK(referrerId === '1', 'the account is linked to the referrer server-side', `referred_by_id=${referrerId}`)
const storedAfter = await page.evaluate(() => localStorage.getItem('roadnet_ref_code'))
OK(storedAfter === null, 'the pending code is cleared once applied', `stored=${String(storedAfter)}`)

// ─── 5c. deep profile route ─────────────────────────────────────────────────
console.log('\n── 5c. /member/:id deep profile ───────────────────────────')
await nav(`${APP}/member/1`)
const memberRendered = await page
  .waitForFunction(() => /community trust|profile unavailable/i.test(document.body.innerText), { timeout: 15000 })
  .then(() => true).catch(() => false)
const memberBody = await text()
OK(memberRendered && page.url().includes('/member/1'), 'the member profile route resolves (no bounce to landing)', page.url().replace(APP, ''))
OK(/community trust/i.test(memberBody) && /Amina Kane/.test(memberBody),
  'the member profile renders published data',
  memberBody.slice(memberBody.indexOf('Amina'), memberBody.indexOf('Amina') + 90))
await shot('member-profile')

// ─── 1. Discover reputation UI ──────────────────────────────────────────────
console.log('\n── 1. Discover profile signals + intro container ─────────')
const discoverToken = await getToken(DISCOVER_EMAIL, DISCOVER_PW)
const disc = await call('/api/discover?limit=30', 'GET', undefined, discoverToken)
const cands = disc.body?.candidates || []
const badged = cands.filter((c) => (c.badges || []).length > 0)
console.log(`   discover feed: ${cands.length} candidates, ${badged.length} carrying badges`)
await signIn(DISCOVER_EMAIL, DISCOVER_PW)
await nav(`${APP}/discover`)
const hasCards = await page.waitForSelector('article', { timeout: 20000 }).then(() => true).catch(() => false)
OK(hasCards, 'the discover feed renders profile cards')
await page.waitForSelector('[aria-label="Reputation signals"]', { timeout: 10000 }).catch(() => {})
const chipInfo = await page.evaluate(() => {
  const rows = [...document.querySelectorAll('[aria-label="Reputation signals"]')]
  return { count: rows.length, sample: rows.map((r) => r.innerText.replace(/\s+/g, ' ').trim()).slice(0, 3) }
})
if (badged.length === 0) {
  console.log('SKIP  no badge-bearing candidate in this feed — card chips not judged')
} else {
  OK(chipInfo.count > 0, 'cards render the reputation signal chips', `${chipInfo.count} rows: ${JSON.stringify(chipInfo.sample)}`)
  OK(chipInfo.sample.some((s) => /Wealth/.test(s)), 'wealth indicator visible on a card', JSON.stringify(chipInfo.sample))
}
const opened = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('article')]
  const target = cards.find((c) => /Wealth|Generous|Gentleman/.test(c.innerText)) || cards[0]
  if (!target) return false
  const btn = [...target.querySelectorAll('button')].find((b) => /Why this match/.test(b.innerText))
  if (!btn) return false
  btn.click()
  return true
})
await sleep(1200)
const modalText = await page.evaluate(() => {
  const d = document.querySelector('div[role="dialog"]')
  return d ? d.innerText.replace(/\s+/g, ' ').trim() : null
})
OK(opened && !!modalText, 'the intro container opens from the card', (modalText || '(none)').slice(0, 90))
OK(!!modalText && /why this match/i.test(modalText), 'the container explains why the match was made')
if (badged.length > 0) {
  OK(!!modalText && /reputation & standing/i.test(modalText), 'the container shows the reputation block')
  OK(!!modalText && /wealth indicator|generosity score|gentleman rating/i.test(modalText),
    'the block names the rating each signal represents')
}
await shot('discover-signals')

// ─── 2. daily 10-message cap ─────────────────────────────────────────────────
console.log('\n── 2. daily free-message cap + upgrade gate ──────────────')
const PLAN_BY_TIER = { FREE: 1, PLUS: 2, GOLD: 4, PLATINUM: 5 }
// Driven on the Platinum member rather than the GOLD one other suites toggle,
// so a concurrent run cannot flip the tier out from under this test. The
// baseline tier is re-asserted at the end however this run ends.
const capToken = await getToken(DISCOVER_EMAIL, DISCOVER_PW)
const me = (await call('/api/me', 'GET', undefined, capToken)).body
const originalTier = String(me.subscriptionTier || 'FREE').toUpperCase()
const BASELINE_TIER = 'PLATINUM'
console.log(`   member #${me.id} tier=${originalTier} today=${sql("select coalesce(window_count,0) from message_allowance where user_id = 336") || 0}`)

// Everything between here and the finally block mutates real state; the tier
// restore runs even if an assertion or a navigation throws mid-section.
try {
// FREE is the state under test, granted through the product's own admin path.
let demoted = false
if (originalTier !== 'FREE') {
  const r = await call('/api/admin/subscriptions/users/336/override', 'POST',
    { planId: 1, reason: 'e2e feature-brief 10-message cap' }, adminToken)
  OK(r.status === 200, 'member moved to FREE for the cap test (admin endpoint)', `${r.status}`)
  demoted = r.status === 200
}

// The cap is per UTC day, so the run starts from a clean day's counter rather
// than inheriting whatever an earlier run (or an earlier day) left behind.
sql('delete from message_allowance where user_id = 336')
const made = []
for (let i = 0; i < 10; i++) {
  const r = await call('/api/chat/68/messages', 'POST',
    { content: `cap test ${i + 1} — daily allowance spend`, protectedMessage: false }, capToken)
  if (r.status !== 200 && r.status !== 201) { FAIL(`free message ${i + 1} accepted within allowance (status ${r.status})`); break }
  made.push(r.body?.id)
}
const spent = sql('select window_count from message_allowance where user_id = 336')
OK(spent === '10', 'the day counter sits at exactly 10 after the allowance is spent', `window_count=${spent}`)

await signIn(DISCOVER_EMAIL, DISCOVER_PW)
await nav(`${APP}/connection?connection=68`)
await page.waitForSelector('#composer-text', { timeout: 15000 }).catch(() => {})
await sleep(5000)
const gate = await page.evaluate(() => {
  const dialog = document.querySelector('div[role="dialog"][aria-label*="free messages for today"]')
  const composer = document.querySelector('#composer-text')
  const mic = document.querySelector('button[aria-label="Record voice message"]')
  const clip = document.querySelector('button[aria-label="Attach file"]')
  return {
    dialog: dialog ? dialog.innerText.replace(/\s+/g, ' ').trim() : null,
    composerDisabled: composer ? composer.disabled : null,
    micDisabled: mic ? mic.disabled : null,
    clipDisabled: clip ? clip.disabled : null,
    body: document.body.innerText.replace(/\s+/g, ' '),
  }
})
OK(!!gate.dialog, 'the upgrade gate modal appears when the limit is reached',
  (gate.dialog || '(not shown)').slice(0, 120))
OK(!!gate.dialog && /See plans/.test(gate.dialog), 'the gate links straight to the plans page')
OK(gate.composerDisabled === true, 'free text messaging is disabled at the limit', `disabled=${gate.composerDisabled}`)
OK(gate.micDisabled === true, 'voice messaging is disabled at the limit', `disabled=${gate.micDisabled}`)
OK(gate.clipDisabled === true, 'attachments are disabled at the limit', `disabled=${gate.clipDisabled}`)
OK(/used your free messages for today/i.test(gate.body), 'the paywall states the daily allowance is spent')
await shot('message-gate')

const eleventh = await call('/api/chat/68/messages', 'POST',
  { content: 'eleventh message must be refused', protectedMessage: false }, capToken)
OK(eleventh.status === 429 && eleventh.body?.code === 'MESSAGE_LIMIT',
  'the server refuses the 11th message with 429 MESSAGE_LIMIT', `${eleventh.status} ${JSON.stringify(eleventh.body).slice(0, 120)}`)
OK(eleventh.body?.message === "You've used your free messages for today — upgrade to keep messaging",
  'the refusal carries the exact product copy', JSON.stringify(eleventh.body?.message))

// ─── cleanup: remove the test messages and the burned allowance ────────────
for (const id of made) {
  if (id) await call(`/api/chat/68/messages/${id}`, 'DELETE', undefined, capToken)
}
sql(`delete from message_allowance where user_id = ${me.id}`)
OK(sql(`select count(*) from message_allowance where user_id = ${me.id}`) === '0',
  'allowance counter cleared so later runs start fresh')

// ─── restore the tier even if something above threw ─────────────────────────
} finally {
const targetTier = originalTier !== 'FREE' ? originalTier : BASELINE_TIER
const now = (await call('/api/me', 'GET', undefined, capToken)).body
const nowTier = String(now?.subscriptionTier || 'FREE').toUpperCase()
if (nowTier !== targetTier) {
  const back = await call(`/api/admin/subscriptions/users/${me.id}/override`, 'POST',
    { planId: PLAN_BY_TIER[targetTier] || 5, reason: 'restore after e2e feature-brief' }, adminToken)
  const after = (await call('/api/me', 'GET', undefined, capToken)).body
  OK(back.status === 200 && String(after?.subscriptionTier || 'FREE').toUpperCase() === targetTier,
    `tier restored to ${targetTier}`, `${back.status} now=${String(after?.subscriptionTier || '').toUpperCase()}`)
} else {
  PASS(`tier already at the baseline ${targetTier}`)
}
}

// ─── 3. Experience / Marketplace chrome ─────────────────────────────────────
console.log('\n── 3. Experience + Marketplace design-system chrome ──────')
await signIn(DISCOVER_EMAIL, DISCOVER_PW)
await nav(`${APP}/experiences`)
await sleep(3500)
const expHeader = await page.evaluate(() => {
  const h = document.querySelector('header h1')
  return h ? h.innerText.trim() : null
})
OK(expHeader === 'Book real experiences', 'Experiences uses the shared PageHeader chrome', String(expHeader))
await shot('experiences')
await nav(`${APP}/marketplace`)
await sleep(3500)
const mktHeader = await page.evaluate(() => {
  const h = document.querySelector('header h1')
  return h ? h.innerText.trim() : null
})
OK(mktHeader === 'Road Marketplace', 'Marketplace uses the shared PageHeader chrome', String(mktHeader))
const sharedHeader = await page.evaluate(() => {
  const h = document.querySelector('h1')?.closest('header')
  return h ? { ring: h.className.includes('ring-'), rounded: h.className.includes('rounded-3xl') } : null
})
OK(!!sharedHeader && sharedHeader.ring && sharedHeader.rounded, 'both headers share the same card treatment',
  JSON.stringify(sharedHeader))
await shot('marketplace')

// ─── 4. Rewards transparency ────────────────────────────────────────────────
console.log('\n── 4. Rewards points / tier / ledger transparency ────────')
// Write one real entry through the product's own admin bonus path — but only
// once per database: later runs assert against the entry the first run left.
const histBefore = await call('/api/rewards/history', 'GET', undefined, discoverToken)
const seeded = Array.isArray(histBefore.body) && histBefore.body.length > 0
if (!seeded) {
  const bonus = await call('/api/admin/rewards/points/bonus', 'POST',
    { userId: 336, amount: 50, reason: 'e2e ledger transparency check' }, adminToken)
  OK(bonus.status === 200, 'a points entry was written through the admin bonus endpoint',
    `${bonus.status} ${JSON.stringify(bonus.body).slice(0, 90)}`)
} else {
  PASS(`ledger already seeded with ${histBefore.body.length} entries — no new write needed`)
}
await nav(`${APP}/rewards`)
await sleep(4000)
const rewardsBody = await text()
OK(/1 · earn/i.test(rewardsBody) && /2 · track/i.test(rewardsBody) && /3 · redeem/i.test(rewardsBody),
  'the earn → track → redeem explainer is present')
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => /Point History/.test(x.innerText))
  if (b) b.click()
})
await sleep(2500)
const ledgerBody = await text()
OK(/live ledger/i.test(ledgerBody), 'the ledger tab announces live tracking')
OK(/Refresh/.test(ledgerBody), 'the ledger offers a manual refresh')
const histApi = await call('/api/rewards/history', 'GET', undefined, discoverToken)
const histCount = Array.isArray(histApi.body) ? histApi.body.length : 0
OK(histCount > 0, 'the ledger endpoint returns the entries', `history rows=${histCount}`)
OK(/[-+]\d+/.test(ledgerBody), 'signed point entries are rendered in the ledger',
  (ledgerBody.match(/[-+]\d+/g) || []).slice(0, 6).join(' ') || '(none)')
if (!seeded) OK(/\+50/.test(ledgerBody), 'the bonus entry (+50) specifically renders', 'the seeded entry')
await shot('rewards-ledger')

// ─── 6. Road Manager stability ──────────────────────────────────────────────
console.log('\n── 6. Road Manager control panel ─────────────────────────')
const errorsBefore = pageErrors.length
const fiveBefore = badResponses.length
const apiBadBefore = apiBad.length
// The panel is a member-side management surface (staff accounts are routed to
// /admin by the guard), so it is driven as the Platinum member who holds the
// capability rather than as the super-admin.
await signIn(DISCOVER_EMAIL, DISCOVER_PW)
await nav(`${APP}/road-manager`)
await sleep(6000)
const rm = await page.evaluate(() => ({
  heading: (document.querySelector('h1') || {}).innerText || null,
  hasRoster: /Add Person|roster|people/i.test(document.body.innerText),
  url: location.pathname,
}))
OK(rm.url === '/road-manager', 'the Road Manager route renders without redirect', rm.url)
OK(!page.url().includes('/login'), 'the session survives the panel load', page.url().replace(APP, ''))
OK(!!rm.heading, 'the panel renders its heading', String(rm.heading).slice(0, 60))
const newErrors = pageErrors.slice(errorsBefore)
const newFive = badResponses.slice(fiveBefore)
OK(newErrors.length === 0, 'no uncaught page errors on Road Manager', newErrors.join(' | ') || 'none')
OK(newFive.length === 0, 'no 5xx responses while loading Road Manager', newFive.join(' | ') || 'none')
const rmApiFails = apiBad.slice(apiBadBefore).filter((s) => s.includes('/road-manager/'))
OK(rmApiFails.length === 0, 'every Road Manager data hook answered without a 4xx/5xx',
  rmApiFails.join(' | ') || 'none')
// The management layer itself: overview, roster, owners, activity and the
// permission/eligibility check the Add Person flow depends on.
const cap = await getToken(DISCOVER_EMAIL, DISCOVER_PW)
const hooks = ['/api/road-manager/overview', '/api/road-manager/managed', '/api/road-manager/owners',
  '/api/road-manager/activity', '/api/road-manager/eligibility']
for (const ep of hooks) {
  const r = await call(ep, 'GET', undefined, cap)
  OK(r.status === 200, `${ep} responds with data for the panel`, `${r.status}`)
}
await shot('road-manager')

await browser.close()
console.log('\n──────────────────────────────────────────────────────────')
if (pageErrors.length) console.log(`page errors: ${pageErrors.join(' | ')}`)
console.log(failures ? `${failures} CHECK(S) FAILED` : 'ALL CHECKS PASSED')
process.exit(failures ? 1 : 0)
