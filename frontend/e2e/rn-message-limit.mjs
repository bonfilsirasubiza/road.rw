/**
 * Daily free-message limit — full spec verification.
 *
 * Everything runs against the live stack (backend :8080, dev frontend :5173,
 * real Postgres) in a real browser. Covers every bullet of the feature spec:
 *
 *   1.  free tier: messages 1..10 all send normally
 *   2.  message 11 blocked with the exact copy + working Upgrade link
 *   3.  the same 11th attempt via the API (UI bypass) is rejected
 *   4.  the day counter rolls over at the reset boundary
 *   5.  PLUS / GOLD / PLATINUM: no limit, no prompt, no counter
 *   6.  downgrade back to FREE: the limit and prompt re-apply
 *   7.  two near-simultaneous sends at the boundary stay atomic
 *
 * State the run changes (tier, allowance row, test messages) is restored at the
 * end so re-runs start from the same place.
 */
import puppeteer from 'puppeteer-core'
import { execSync } from 'node:child_process'
import { getToken, openSession } from './_session.mjs'

const APP = 'http://localhost:5173'
const API = 'http://localhost:8080'
const COPY = "You've used your free messages for today — upgrade to keep messaging"

const FREE_EMAIL = 'freelimitqa@example.com'
const FREE_PW = 'Test@12345'
const ADMIN_EMAIL = 'admin@gmail.com'
const ADMIN_PW = 'Admin@12345'
const USER_ID = 373
const CONNECTION_ID = 71
const PLAN = { FREE: 1, PLUS: 2, GOLD: 4, PLATINUM: 5 }

let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }
const OK = (c, l, d = '') => (c ? PASS(`${l}${d ? ` -- ${d}` : ''}`) : FAIL(`${l}${d ? ` -- ${d}` : ''}`))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sql = (q) => execSync(`psql -h localhost -U postgres -d roadnet_platform2 -tA -c "${q}"`, {
  env: { ...process.env, PGPASSWORD: 'postgres123' }, encoding: 'utf-8',
}).trim()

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

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 950 })
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 160)))
const body = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))

const send = (token, content) =>
  call(`/api/chat/${CONNECTION_ID}/messages`, 'POST', { content, protectedMessage: false }, token)
const limits = (token) => call('/api/chat/limits', 'GET', undefined, token)

const freeToken = await getToken(FREE_EMAIL, FREE_PW)
const adminToken = await getToken(ADMIN_EMAIL, ADMIN_PW)
const originalTier = String((await call('/api/me', 'GET', undefined, freeToken)).body?.subscriptionTier || 'FREE').toUpperCase()

const made = []
try {
  // ─── baseline: a clean day, and a quota that describes the day ─────────────
  console.log('\n── baseline ──────────────────────────────────────────────')
  sql(`delete from message_allowance where user_id = ${USER_ID}`)
  await call('/api/admin/subscriptions/users/373/override', 'POST',
    { planId: PLAN.FREE, reason: 'e2e daily message limit' }, adminToken)

  let q = (await limits(freeToken)).body
  OK(q.unlimited === false, 'free tier is not unlimited', JSON.stringify(q.unlimited))
  OK(q.limit === 10 && q.remaining === 10, 'the day starts with 10 available', `remaining=${q.remaining}`)
  OK(q.upgradeDirective === COPY, 'the directive is the exact product copy', JSON.stringify(q.upgradeDirective))
  OK(q.lifetime === false, 'the allowance is not lifetime', JSON.stringify(q.lifetime))
  const utcNow = new Date()
  const reset = q.resetAt ? new Date(q.resetAt) : null
  const nextUtcMidnight = new Date(Date.UTC(
    utcNow.getUTCFullYear(), utcNow.getUTCMonth(), utcNow.getUTCDate() + 1, 0, 0, 0))
  OK(!!reset && reset.getTime() === nextUtcMidnight.getTime(),
    'resetAt is the next midnight UTC', q.resetAt)

  // ─── UI while there is still room: nothing nags ────────────────────────────
  console.log('\n── under the limit (UI) ──────────────────────────────────')
  await openSession(page, FREE_EMAIL, FREE_PW, sleep)
  await page.goto(`${APP}/connection?connection=${CONNECTION_ID}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#composer-text', { timeout: 20000 }).catch(() => {})
  await sleep(4000)
  const under = await page.evaluate(() => ({
    disabled: document.querySelector('#composer-text')?.disabled ?? null,
    paywall: document.body.innerText.includes("You've used your free messages for today"),
    counter: /\d+ free messages? left/i.test(document.body.innerText),
  }))
  OK(under.disabled === false, 'the composer is usable while room remains', `disabled=${under.disabled}`)
  OK(!under.paywall, 'no paywall is shown before the limit is reached')
  OK(!under.counter, 'no running "N left" count is shown before the limit')

  // ─── 1. messages 1..10 all send ────────────────────────────────────────────
  console.log('\n── 1. free tier: ten messages send ───────────────────────')
  let allTen = true
  for (let i = 1; i <= 10; i++) {
    const r = await send(freeToken, `daily cap ${i}`)
    if (r.status !== 200 && r.status !== 201) {
      allTen = false
      FAIL(`message ${i} accepted within the allowance (status ${r.status})`)
      break
    }
    made.push(r.body?.id)
    const left = r.body?.freeMessagesRemaining
    if (left !== 10 - i) FAIL(`message ${i} reports ${left} remaining, expected ${10 - i}`)
  }
  OK(allTen, 'messages 1 through 10 all send normally', `${made.length} sent`)
  q = (await limits(freeToken)).body
  OK(q.remaining === 0, 'the tenth message leaves none for today', `remaining=${q.remaining}`)

  // ─── 2./3. the eleventh is refused, in the UI and over the wire ────────────
  console.log('\n── 2/3. the eleventh message ─────────────────────────────')
  const eleven = await send(freeToken, 'the eleventh must be refused')
  OK(eleven.status === 429 && eleven.body?.code === 'MESSAGE_LIMIT',
    'the API refuses message 11 with 429 MESSAGE_LIMIT',
    `${eleven.status} ${JSON.stringify(eleven.body?.code)}`)
  OK(eleven.body?.message === COPY, 'the refusal carries the exact product copy',
    JSON.stringify(eleven.body?.message))

  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#composer-text', { timeout: 20000 }).catch(() => {})
  await sleep(5000)
  const gate = await page.evaluate(() => {
    const composer = document.querySelector('#composer-text')
    const banner = [...document.querySelectorAll('div')]
      .find((d) => d.innerText?.includes("You've used your free messages for today"))
    const link = banner ? [...banner.querySelectorAll('button')].find((b) => /Upgrade/i.test(b.innerText)) : null
    return {
      disabled: composer ? composer.disabled : null,
      placeholder: composer ? composer.placeholder : null,
      copyOnScreen: document.body.innerText.includes("You've used your free messages for today"),
      hasUpgradeButton: !!link,
      counter: /\d+ free messages? left/i.test(document.body.innerText),
    }
  })
  OK(gate.disabled === true, 'the composer is disabled the instant the limit is hit', `disabled=${gate.disabled}`)
  OK(gate.copyOnScreen, 'the exact prompt is on screen', COPY)
  OK(gate.hasUpgradeButton, 'the paywall bar offers an Upgrade button')
  OK(!gate.counter, 'no leftover "N left" meter after the limit')
  await page.screenshot({ path: '/tmp/rn-daily-limit.png' })

  // The button opens the gate; its primary action must reach the plans page.
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /Upgrade/i.test(x.innerText))
    if (b) b.click()
  })
  await sleep(1500)
  const dialog = await page.evaluate(() => {
    const d = document.querySelector('div[role="dialog"]')
    if (!d) return null
    const link = d.querySelector('a[href="/subscription"]')
    return { text: d.innerText.replace(/\s+/g, ' ').trim(), href: link ? link.getAttribute('href') : null }
  })
  OK(!!dialog, 'the upgrade gate opens', (dialog?.text || '(none)').slice(0, 90))
  OK(!!dialog && dialog.href === '/subscription', 'the Upgrade action links to the subscription page',
    String(dialog?.href))
  OK(!!dialog && dialog.text.includes(COPY), 'the gate shows the exact product copy')

  // ─── 4. the day rolls over ─────────────────────────────────────────────────
  console.log('\n── 4. daily reset ────────────────────────────────────────')
  sql(`update message_allowance set window_start = (now() at time zone 'utc') - interval '1 day', updated_at = now() where user_id = ${USER_ID}`)
  q = (await limits(freeToken)).body
  OK(q.remaining === 10, 'a row from the previous UTC day reads as a full allowance', `remaining=${q.remaining}`)
  const afterReset = await send(freeToken, 'first message of the new day')
  OK(afterReset.status === 200 || afterReset.status === 201,
    'the first message after the boundary sends', `${afterReset.status}`)
  if (afterReset.body?.id) made.push(afterReset.body.id)
  OK(afterReset.body?.freeMessagesRemaining === 9, 'the counter restarts at ten for the new day',
    `remaining=${afterReset.body?.freeMessagesRemaining}`)

  // ─── 5. paid tiers ─────────────────────────────────────────────────────────
  console.log('\n── 5. PLUS / GOLD / PLATINUM are unlimited ───────────────')
  for (const tier of ['PLUS', 'GOLD', 'PLATINUM']) {
    const r = await call('/api/admin/subscriptions/users/373/override', 'POST',
      { planId: PLAN[tier], reason: `e2e daily limit ${tier}` }, adminToken)
    if (r.status !== 200) { FAIL(`${tier} grant failed (${r.status})`); continue }

    const pq = (await limits(freeToken)).body
    OK(pq.unlimited === true, `${tier} reports unlimited`, JSON.stringify(pq.unlimited))
    OK(pq.upgradeDirective === null, `${tier} is never shown an upgrade prompt`,
      JSON.stringify(pq.upgradeDirective))
    OK(pq.resetAt === null, `${tier} has no reset countdown`, JSON.stringify(pq.resetAt))
    OK(pq.remaining === -1, `${tier} reports no countable remainder`, JSON.stringify(pq.remaining))

    let sent = 0
    for (let i = 0; i < 12; i++) {   // 12 > the free cap of 10
      const s = await send(freeToken, `${tier} unlimited ${i + 1}`)
      if (s.status === 200 || s.status === 201) { sent++; made.push(s.body?.id) }
      else { FAIL(`${tier} message ${i + 1} was refused (status ${s.status})`); break }
    }
    OK(sent === 12, `${tier} sent 12 messages with no cap`, `${sent} sent`)

    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('#composer-text', { timeout: 20000 }).catch(() => {})
    await sleep(4500)
    const ui = await page.evaluate(() => ({
      disabled: document.querySelector('#composer-text')?.disabled ?? null,
      paywall: document.body.innerText.includes("You've used your free messages for today"),
      counter: /\d+ free messages? left/i.test(document.body.innerText),
    }))
    OK(ui.disabled === false, `${tier} composer stays enabled`, `disabled=${ui.disabled}`)
    OK(!ui.paywall, `${tier} never renders the paywall`)
    OK(!ui.counter, `${tier} never renders a message counter`)
  }

  // ─── 6. back to FREE ───────────────────────────────────────────────────────
  console.log('\n── 6. downgrade re-applies the limit ──────────────────────')
  await call('/api/admin/subscriptions/users/373/override', 'POST',
    { planId: PLAN.FREE, reason: 'e2e daily limit back to free' }, adminToken)
  sql(`delete from message_allowance where user_id = ${USER_ID}`)
  const backQ = (await limits(freeToken)).body
  OK(backQ.unlimited === false, 'the allowance re-applies after downgrade', JSON.stringify(backQ.unlimited))
  OK(backQ.limit === 10 && backQ.remaining === 10, 'the member is back to ten a day',
    `remaining=${backQ.remaining}`)

  let reSent = 0
  for (let i = 0; i < 10; i++) {
    const s = await send(freeToken, `post-downgrade ${i + 1}`)
    if (s.status === 200 || s.status === 201) { reSent++; made.push(s.body?.id) }
  }
  OK(reSent === 10, 'ten messages again after the downgrade', `${reSent} sent`)
  const reEleven = await send(freeToken, 'post-downgrade eleven')
  OK(reEleven.status === 429 && reEleven.body?.message === COPY,
    'the eleventh is refused again with the exact copy',
    `${reEleven.status} ${JSON.stringify(reEleven.body?.message)}`)

  // ─── 7. atomicity at the boundary ──────────────────────────────────────────
  console.log('\n── 7. two concurrent sends at the boundary ────────────────')
  sql(`update message_allowance set window_count = 9, window_start = (now() at time zone 'utc'), messages_sent = 9 where user_id = ${USER_ID}`)
  const [a, b] = await Promise.all([
    send(freeToken, 'race A — wants to be number ten'),
    send(freeToken, 'race B — wants to be number ten too'),
  ])
  const statuses = [a.status, b.status].sort((x, y) => x - y)
  const okCount = [a, b].filter((r) => r.status === 200 || r.status === 201).length
  const rejected = [a, b].filter((r) => r.status === 429).length
  OK(okCount === 1 && rejected === 1,
    'exactly one of the two concurrent sends wins', `statuses=${JSON.stringify(statuses)}`)
  OK(sql(`select window_count from message_allowance where user_id = ${USER_ID}`) === '10',
    'the counter ends at exactly 10 — no 11th message slipped through',
    `window_count=${sql(`select window_count from message_allowance where user_id = ${USER_ID}`)}`)
  for (const r of [a, b]) if (r.body?.id) made.push(r.body.id)
  ;[a, b].forEach((r, i) => {
    if (r.status === 429) OK(r.body?.message === COPY, `the losing send carries the exact copy`, JSON.stringify(r.body?.message))
    void i
  })
} finally {
  // ─── restore everything this run changed ───────────────────────────────────
  console.log('\n── cleanup ───────────────────────────────────────────────')
  for (const id of made) if (id) await call(`/api/chat/${CONNECTION_ID}/messages/${id}`, 'DELETE', undefined, freeToken)
  sql(`delete from message_allowance where user_id = ${USER_ID}`)
  await call('/api/admin/subscriptions/users/373/override', 'POST',
    { planId: PLAN[originalTier] || PLAN.FREE, reason: 'restore after e2e daily limit' }, adminToken)
  const after = String((await call('/api/me', 'GET', undefined, freeToken)).body?.subscriptionTier || 'FREE').toUpperCase()
  OK(after === (originalTier in PLAN ? originalTier : 'FREE'), `tier restored to ${originalTier}`, `now=${after}`)
  OK(sql(`select count(*) from message_allowance where user_id = ${USER_ID}`) === '0',
    'allowance counter cleared so later runs start fresh')
}

await browser.close()
if (pageErrors.length) console.log(`page errors: ${pageErrors.join(' | ')}`)
console.log('──────────────────────────────────────────────────────────')
console.log(failures ? `${failures} CHECK(S) FAILED` : 'ALL CHECKS PASSED')
process.exit(failures ? 1 : 0)
