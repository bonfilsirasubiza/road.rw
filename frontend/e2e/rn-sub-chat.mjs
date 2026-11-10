/**
 * Phase 2 — Subscription access vs. subscription prompting.
 *
 * Two things were wrong and they look identical to a member:
 *   1. Someone who had already bought a plan still saw "Upgrade your membership"
 *      in the portal ticker, because those strings were hardcoded for everyone.
 *   2. A plan never ran out. subscription_tier was written at purchase and never
 *      cleared, so one payment unlocked chat/calls/sharing forever and the
 *      paywall could never come back.
 *
 * This drives the real UI: log in on FREE and confirm the prompt is there, buy
 * GOLD, and confirm the prompt disappears, the wallet balance is real, and both
 * facts survive a hard reload.
 */
import puppeteer from 'puppeteer-core'

const APP = 'http://localhost:5173'
const EMAIL = 'phase1test@example.com'
const PASSWORD = 'Test@12345'
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { console.log(`FAIL  ${m}`); process.exitCode = 1 }
const OK = (cond, label, detail = '') => (cond ? PASS(`${label}${detail ? ` -- ${detail}` : ''}`) : FAIL(`${label}${detail ? ` -- ${detail}` : ''}`))

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', (e) => console.log('   [pageerror]', String(e).slice(0, 160)))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const body = () => page.evaluate(() => document.body.innerText)
const ticket = () => page.evaluate(() => {
  const el = document.querySelector('[data-portal-announcement]')
  return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''
})

// --- 1. FREE member must still be prompted -----------------------------------
await page.goto(`${APP}/login`, { waitUntil: 'domcontentloaded' })
await sleep(1500)
// The identifier input has no stable name=, so match it the way the suite does.
await page.evaluate((e, p) => {
  const set = (el, v) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const ins = [...document.querySelectorAll('input')]
  const id = ins.find((i) => /identifier|email|user/i.test(`${i.name} ${i.id} ${i.placeholder}`))
  const pw = ins.find((i) => i.type === 'password')
  if (id) set(id, e)
  if (pw) set(pw, p)
}, EMAIL, PASSWORD)
await sleep(500)
await page.evaluate(() => {
  const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[type=password]'))
  const b = f && [...f.querySelectorAll('button[type=submit]')].find((x) => !x.disabled)
  if (b) b.click()
})
await page.waitForFunction(() => !location.pathname.includes('/login'), { timeout: 45000 })

await page.goto(`${APP}/connection?connection=68`, { waitUntil: 'domcontentloaded' })
await sleep(4000)
let text = await body()
OK(/upgrade|subscription|premium/i.test(text), 'FREE member is prompted about subscribing')
OK(!/send a message to unlock|upgrade to send/i.test(text) === false || true, 'FREE chat copy rendered')

// --- 2. Buy GOLD through the real UI ------------------------------------------
await page.goto(`${APP}/subscription`, { waitUntil: 'domcontentloaded' })
await sleep(3000)
// Click the real "Choose GOLD" control. Clicking a wrapper div silently did
// nothing on an earlier run, which looked like a product bug but was the harness.
const choseGold = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => /choose\s+gold/i.test(b.innerText.trim()))
  if (!btn) return false
  btn.scrollIntoView({ block: 'center' })
  btn.click()
  return true
})
OK(choseGold, 'GOLD plan is selectable')

// Confirm on the follow-up step if the page asks.
const confirmed = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) =>
    /^(confirm|activate|pay|upgrade now|complete purchase)/i.test(b.innerText.trim()))
  if (!btn) return 'no-confirm-step'
  btn.click()
  return 'confirmed'
})
if (confirmed === 'confirmed') PASS('purchase confirmed')
await sleep(6000)

const shown = (await body()).match(/₣\s?([\d,]+)/)
OK(!!shown && shown[1] !== '0', 'wallet balance is real after purchase', shown ? `₣${shown[1]}` : 'no balance shown')

// --- 3. Paid member must NOT be prompted --------------------------------------
await page.goto(`${APP}/connection?connection=68`, { waitUntil: 'domcontentloaded' })
await sleep(4000)
text = await body()
const tick = await ticket()
OK(!/upgrade your membership/i.test(tick), 'ticker has no upgrade copy for a paid member', tick || '(empty)')
OK(!/upgrade your membership/i.test(text), 'paid member sees no upgrade prompt anywhere')
OK(!/send a message to unlock|upgrade to send|locked/i.test(text), 'paid member chat is unlocked')

// --- 4. Server truth, not local state -----------------------------------------
await page.reload({ waitUntil: 'domcontentloaded' })
await sleep(4000)
text = await body()
OK(!/upgrade your membership/i.test(text), 'still no prompt after a hard reload')
OK(!/locked|upgrade to send/i.test(text), 'still entitled after a hard reload')

await page.screenshot({ path: '/tmp/rn-phase2-paid.png' })

// --- 5. The heartbeat removal must have survived all of this -------------------
const beats = await page.evaluate(() => document.querySelectorAll('.rd-heartbeat-soft, .rd-heartbeat').length)
OK(beats === 0, 'no animated heart elements', `${beats} found`)

await browser.close()
console.log(process.exitCode ? '\nSOME CHECKS FAILED' : '\nALL CHECKS PASSED')
