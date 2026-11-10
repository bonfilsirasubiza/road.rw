/**
 * Part 2.2 — Chat subscription gate.
 *
 * Two states, one account, both driven for real:
 *   A. paid      -> the member must see NO subscription prompt anywhere in the
 *                   chat surface (no upgrade copy in the portal ticker, the call
 *                   control not locked, server says paid).
 *   B. expired   -> the subscription is cancelled through the product's own
 *                   admin endpoint (the same call the hourly expiry sweep makes),
 *                   and the prompt must come back: upgrade copy in the ticker,
 *                   call control locked, server says not paid.
 *
 * Everything is checked against the running server (`/chat/entitlements`) and
 * the state is restored at the end, so the run leaves the account as it found it.
 */
import puppeteer from 'puppeteer-core'
import { openSession, getToken } from './_session.mjs'

const APP = 'http://localhost:5173'
const API = 'http://localhost:8080'
const MEMBER_EMAIL = process.argv[2] || 'rnlikeriqbzs@example.com'
const MEMBER_PW = process.argv[3] || 'Test@12345'
const ADMIN_EMAIL = 'admin@gmail.com'
const ADMIN_PW = 'Admin@12345'

let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }
const OK = (c, l, d = '') => (c ? PASS(`${l}${d ? ` -- ${d}` : ''}`) : FAIL(`${l}${d ? ` -- ${d}` : ''}`))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const login = async (identifier, password) => {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  })
  if (!res.ok) throw new Error(`login failed ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return { token: data.token, user: data.user }
}
const adminCall = async (token, path, method = 'GET', body) => {
  const res = await fetch(`${API}/api/admin/subscriptions${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  return { status: res.status, body: text }
}

const PLAN_BY_TIER = { FREE: 1, PLUS: 2, GOLD: 4, PLATINUM: 5 }

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', (e) => console.log('   [pageerror]', String(e).slice(0, 160)))

const memberToken = await getToken(MEMBER_EMAIL, MEMBER_PW)
const { token: adminToken } = await getToken('admin@gmail.com', 'Admin@12345')
const member = await (await fetch(`${API}/api/me`, { headers: { Authorization: `Bearer ${memberToken}` } })).json()
const memberId = member.id
console.log(`member ${member.email} (#${memberId}, tier ${member.subscriptionTier})`)

const originalTier = member.subscriptionTier || 'FREE'

async function signInUI() {
  // One cached, real, server-issued token per account (see _session.mjs): the
  // login endpoint only allows 5 attempts per identifier per 5 minutes, and a
  // rate-limit 429 says nothing about the gate under test.
  await openSession(page, MEMBER_EMAIL, MEMBER_PW, sleep)
}

/** Everything the gate is judged on, read from the running UI + running API. */
async function snapshot(route) {
  await page.goto(`${APP}${route}`, { waitUntil: 'domcontentloaded' })
  await sleep(3500)
  const ticker = await page.evaluate(() => {
    const el = document.querySelector('[data-portal-announcement]')
    return el ? el.innerText.replace(/\s+/g, ' ').trim() : '(no ticker)'
  })
  const callTitle = await page.evaluate(() => {
    const b = document.querySelector('button[aria-label="Voice call"], button[aria-label="Video call"]')
    return b ? b.getAttribute('title') : '(no call button)'
  })
  const ent = await page.evaluate(async (api, tok) => {
    const r = await fetch(`${api}/api/chat/entitlements`, { headers: { Authorization: `Bearer ${tok}` } })
    if (!r.ok) return { error: r.status }
    const d = await r.json()
    return { paid: d.paid, plan: d.plan, voice: d.features?.VOICE_CALL, image: d.features?.IMAGE_ATTACHMENT }
  }, API, memberToken)
  const upgradeCopy = /upgrade your membership|subscription updates/i.test(ticker)
  if (page.url().includes('/login')) console.log('   [warn] redirected to /login during snapshot')
  // The API reports the plan lower-cased (`free`, `gold`); normalise here so the
  // assertions compare values rather than spelling.
  ent.plan = String(ent.plan || '').toUpperCase()
  return { ticker, callTitle, ent, upgradeCopy }
}

function report(label, s, expectPaid) {
  console.log(`\n── ${label} ──────────────────────────────`)
  console.log(`   ticker: ${s.ticker.slice(0, 140)}`)
  console.log(`   call button title: ${s.callTitle}   entitlements: ${JSON.stringify(s.ent)}`)
  if (expectPaid) {
    OK(!s.upgradeCopy, 'paid member sees no subscription prompt in chat', s.upgradeCopy ? 'upgrade copy present' : 'no upgrade copy')
    OK(s.ent.paid === true && s.ent.plan !== 'FREE', 'server says the member is paid', `plan=${s.ent.plan}`)
    OK(s.ent.voice === true, 'voice call is unlocked for the paid member', `voice=${s.ent.voice}`)
    OK(s.callTitle === 'Voice call', 'call control is not locked', s.callTitle)
  } else {
    OK(s.upgradeCopy, 'cancelled member is prompted again', s.ticker.slice(0, 90))
    OK(s.ent.paid === false && s.ent.plan === 'FREE', 'server says the member is back on FREE', `plan=${s.ent.plan}`)
    OK(s.ent.voice === false, 'voice call is locked again', `voice=${s.ent.voice}`)
    OK(/paid feature/i.test(s.callTitle || ''), 'call control shows the paid-feature lock', s.callTitle)
  }
}

// ─── A. make the member paid through the product's own admin path ────────────
// A FREE account has no paid plan to grant, so the paid half of the test buys
// the cheapest real paid plan (GOLD). The account is returned to its original
// tier at the end either way.
const grantPlanId = originalTier && originalTier !== 'FREE' ? (PLAN_BY_TIER[originalTier] || 4) : 4
const grant = await adminCall(adminToken, `/users/${memberId}/override`, 'POST',
  { planId: grantPlanId, reason: 'e2e 2.2 subscription gate' })
OK(grant.status === 200 && grantPlanId !== 1, 'admin granted a paid plan (real endpoint)', `${grant.status} ${grant.body.slice(0, 120)}`)

await signInUI()
const paid = await snapshot('/connection?connection=68')
report('A — subscribed member in chat', paid, true)
const paidTickerPage = await snapshot('/moments')
OK(!paidTickerPage.upgradeCopy, 'paid member sees no upgrade copy on other portal pages too')

// ─── B. cancel it: the same call the expiry sweep makes ──────────────────────
const cancel = await adminCall(adminToken, `/users/${memberId}/cancel`, 'POST')
OK(cancel.status === 200 && /"movedToFree":true/.test(cancel.body),
  'subscription cancelled and member moved back to FREE', cancel.body)

// The browser session survives the cancel, and a fresh load re-reads /api/me —
// re-logging-in here would only spend the login rate limit for no benefit.
const free = await snapshot('/connection?connection=68')
OK(!page.url().includes('/login'), 'session survived the tier change (still signed in)', page.url().replace(APP, ''))
report('B — cancelled member in chat', free, false)
const freeTickerPage = await snapshot('/moments')
OK(freeTickerPage.upgradeCopy, 'upgrade prompt is back on other portal pages too')

// ─── restore whatever the account started as ─────────────────────────────────
if (originalTier && originalTier !== 'FREE') {
  const restore = await adminCall(adminToken, `/users/${memberId}/override`, 'POST',
    { planId: PLAN_BY_TIER[originalTier] || 4, reason: 'restore state after e2e 2.2' })
  OK(restore.status === 200, `restored original tier ${originalTier}`, restore.body.slice(0, 100))
}

await browser.close()
console.log(failures ? `\n${failures} CHECK(S) FAILED` : '\nALL CHECKS PASSED')
process.exit(failures ? 1 : 0)
