/**
 * Phase 4 — Log out from every portal.
 *
 * Four portals each render their own chrome: member, provider, organization and
 * admin. Signing out of one has to end the session everywhere, and it has to
 * leave nothing of the previous member behind.
 *
 * What this reproduces, in order:
 *   1. Does the logout control work in each portal, and land somewhere sane?
 *   2. Is the old JWT still accepted by the server afterwards? Stateless JWTs
 *      are not revoked by deleting them from localStorage, so "logged out" may
 *      only be true on the screen that clicked it.
 *   3. Which roadnet_* keys survive? A leftover intended-destination or pending
 *      like silently applies to whoever signs in next on a shared machine.
 *   4. Does signing out in one tab sign out the others?
 */
import puppeteer from 'puppeteer-core'

const APP = 'http://localhost:5173'
const API = 'http://localhost:8080'
const EMAIL = 'phase1test@example.com'
const PASSWORD = 'Test@12345'

let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const storage = () => page.evaluate(() => Object.keys(window.localStorage).sort())

const signIn = async () => {
  await page.goto(`${APP}/login`, { waitUntil: 'domcontentloaded' })
  await sleep(1500)
  await page.evaluate((e, p) => {
    const set = (el, v) => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const ins = [...document.querySelectorAll('input')]
    const id = ins.find((i) => /identifier|email|user/i.test(`${i.name} ${i.id} ${i.placeholder}`))
    const pw = ins.find((i) => i.type === 'password')
    if (id) set(id, e)
    if (pw) set(pw, p)
  }, EMAIL, PASSWORD)
  await sleep(400)
  await page.evaluate(() => {
    const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[type=password]'))
    const b = f && [...f.querySelectorAll('button[type=submit]')].find((x) => !x.disabled)
    if (b) b.click()
  })
  await page.waitForFunction(() => !location.pathname.includes('/login'), { timeout: 45000 })
}

// "Log out" lives inside the avatar dropdown, so the menu must be opened first.
// The trigger carries the member's name ("Jane Member"), not an image, and there
// is no stable test id on it.
const clickLogOut = async () => page.evaluate(() => {
  const direct = [...document.querySelectorAll('button')].find((b) => /log ?out|sign out/i.test(b.innerText))
  if (direct) { direct.click(); return 'direct' }
  const headerButtons = [...document.querySelectorAll('header button')]
  const trigger = headerButtons.find((b) => /member$/i.test(b.innerText.trim()))
    || headerButtons[headerButtons.length - 1]
  if (!trigger) return 'no-trigger'
  trigger.click()
  return 'opened'
})

// --- 1. build up the state a real member would have lying around --------------
await page.setViewport({ width: 1440, height: 900 })
await signIn()
await page.goto(`${APP}/moments`, { waitUntil: 'domcontentloaded' })
await sleep(2500)

// Leaves behind: where they were going, and a like waiting to be replayed.
await page.evaluate((remembered) => {
  localStorage.setItem('roadnet_intended_destination', JSON.stringify('/moments?moment=28'))
  localStorage.setItem('roadnet_pending_reaction', JSON.stringify({ momentId: 28, emoji: '❤️' }))
  localStorage.setItem('roadnet_setup_draft', JSON.stringify({ phoneNumber: '+250788000000', bio: 'private note' }))
  localStorage.setItem('roadnet_remembered_identifier', window.__rnEmail || 'member@example.com')
})

const tokenBefore = await page.evaluate(() => localStorage.getItem('roadnet_token'))
const keysBefore = await storage()

// --- 2. sign out through the member portal ------------------------------------
await clickLogOut()
await sleep(1200)
await clickLogOut()
await sleep(3500)

const urlAfter = page.url().replace(APP, '')
const keysAfter = await storage()

if (keysAfter.includes('roadnet_token')) FAIL('member portal: token still in storage after Log out')
else PASS('member portal: token cleared')

// Device preferences are expected to survive: theme, sidebar widths, locale.
const leftovers = keysAfter.filter((k) => !['roadnet_theme', 'roadnet_sidebar', 'roadnet_sidebar_admin',
  'roadnet_sidebar_org', 'roadnet_sidebar_provider', 'i18nextLng'].includes(k))
leftovers.length
  ? FAIL(`identity/session state survived logout: ${leftovers.join(', ')}`)
  : PASS('no identity or in-flight state survives logout')

// --- 3. is the JWT actually dead server-side? ---------------------------------
const stillValid = await page.evaluate(async (api, tok) => {
  const r = await fetch(`${api}/api/me`, { headers: { Authorization: `Bearer ${tok}` } })
  return r.status
}, API, tokenBefore)
stillValid === 401
  ? PASS('server rejects the old token after logout (revoked)')
  : FAIL(`server still accepts the old token after logout (HTTP ${stillValid})`)

console.log(`      (landed on ${urlAfter})`)

// --- 4. cross-tab ------------------------------------------------------------
await signIn()
const tab2 = await browser.newPage()
await tab2.goto(`${APP}/moments`, { waitUntil: 'domcontentloaded' })
await sleep(2000)
const tab2Authed = await tab2.evaluate(() => !!localStorage.getItem('roadnet_token'))
if (tab2Authed) {
  await clickLogOut()
  await sleep(1200)
  await clickLogOut()
  await sleep(3000)
  const tab2After = await tab2.evaluate(() => ({
    token: !!localStorage.getItem('roadnet_token'),
    path: location.pathname,
  }))
  tab2After.token
    ? FAIL('second tab is still signed in after logging out of the first')
    : PASS('logging out of one tab signs out the other')
  await tab2.close()
} else {
  console.log('SKIP  cross-tab check (second tab did not share storage)')
}

// --- 5. the other three portals ---------------------------------------------
// Each has its own chrome and its own logout handler, so "logged out of the
// member portal" says nothing about provider / organization / admin.
const PORTALS = [
  ['/provider/dashboard', 'provider'],
  ['/organization', 'organization'],
  ['/admin', 'admin'],
]
for (const [route, label] of PORTALS) {
  // Check the role from the session we already have. Logging in again per portal
  // would burn the login rate limit (5 per 5 minutes per IP), which is correct
  // security behaviour but makes a loop like this fail for the wrong reason.
  const role = await page.evaluate(() => {
    try { return JSON.parse(localStorage.getItem('roadnet_user') || '{}').role || '' } catch { return '' }
  })
  if (role && !new RegExp(label, 'i').test(role) && !(label === 'admin' && /admin/i.test(role))) {
    console.log(`SKIP  ${label} portal (this account's role is ${role})`)
    continue
  }
  await signIn()
  const tok = await page.evaluate(() => localStorage.getItem('roadnet_token'))
  await page.goto(`${APP}${route}`, { waitUntil: 'domcontentloaded' })
  await sleep(2500)
  const onPortal = page.url().includes(label === 'admin' ? 'admin' : label)
  if (!onPortal) {
    console.log(`SKIP  ${label} portal (this account cannot reach ${route})`)
    continue
  }
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /log ?out|sign out/i.test(x.innerText))
    if (b) b.click()
  })
  await sleep(3000)
  const after = await page.evaluate(() => ({
    token: localStorage.getItem('roadnet_token'),
    path: location.pathname,
  }))
  if (after.token) FAIL(`${label} portal: token survived logout`)
  else PASS(`${label} portal: signed out and token cleared`)
  const dead = await page.evaluate(async (api, t) => {
    if (!t) return 'n/a'
    const r = await fetch(`${api}/api/me`, { headers: { Authorization: `Bearer ${t}` } })
    return r.status
  }, API, tok)
  dead === 401 ? PASS(`${label} portal: token revoked server-side`) : FAIL(`${label} portal: token still accepted (${dead})`)
}

await browser.close()
console.log(failures ? `\n${failures} CHECK(S) FAILED` : '\nALL CHECKS PASSED')
process.exit(failures ? 1 : 0)
