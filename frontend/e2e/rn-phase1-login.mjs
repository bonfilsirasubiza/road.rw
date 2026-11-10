/**
 * PHASE 1 login-path acceptance test.
 *
 * A member picks an experience from the public catalogue, is asked to sign in
 * from inside that experience's booking context, and must come back to the same
 * experience rather than a generic dashboard.
 */
import puppeteer from 'puppeteer-core'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const email = process.argv[2]
const password = process.argv[3] || 'Test@12345'

const results = []
const check = (name, pass, detail = '') => {
  results.push({ name, pass })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' :: ' + detail : ''}`)
}

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 950 })
page.on('pageerror', (e) => console.log('  [pageerror]', String(e).slice(0, 140)))

const path = () => page.url().replace('http://localhost:5173', '')
const intended = () => page.evaluate(() => sessionStorage.getItem('roadnet_intended_destination'))

// 1. Public catalogue, anonymous.
await page.goto('http://localhost:5173/experiences/browse', { waitUntil: 'networkidle2', timeout: 60000 })
await sleep(1200)

// 2. Open the first experience.
// ExperienceCard's only action is a "Learn More" button that opens the drawer.
const openedId = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => /learn more/i.test(x.textContent) && !x.disabled)
  if (!b) return null
  const card = b.closest('div')
  b.click()
  return (card?.querySelector('h3')?.textContent || 'experience').trim().slice(0, 30)
})
await sleep(1800)
check('opened an experience from the public catalogue', Boolean(openedId), String(openedId))

// 3. The member sign-in CTA must prompt, not dump a bare login page.
const prompted = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button, a')].find((b) => /sign in to the portal/i.test(b.textContent))
  if (!btn) return 'no-cta'
  btn.click()
  return 'clicked'
})
await sleep(1200)
check('member booking CTA is present and clicked', prompted === 'clicked', prompted)

const sentToLogin = /\/login\?redirect=/.test(await path())
const dialogShown = await page.evaluate(() => !!document.querySelector('[role="dialog"]'))
check('anonymous booking CTA demands sign-in', sentToLogin || dialogShown, `${await path()} dialog=${dialogShown}`)

const remembered = await intended()
check('destination remembered before authenticating', Boolean(remembered), String(remembered))

// 4. Sign in for real.
const signedIn = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => /sign in/i.test(x.textContent.trim()) && !/create/i.test(x.textContent))
  if (b) { b.click(); return true }
  return false
})
await sleep(1500)
if (!page.url().includes('/login')) await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' })
await page.evaluate((e, p) => {
  const set = (el, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const ins = [...document.querySelectorAll('input')]
  const id = ins.find((i) => /identifier|email|user/i.test(i.name + i.id + i.placeholder))
  const pw = ins.find((i) => i.type === 'password')
  if (id) set(id, e)
  if (pw) set(pw, p)
}, email, password)
await sleep(500)
await page.evaluate(() => {
  const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[type=password]'))
  const b = f && [...f.querySelectorAll('button[type=submit]')].find((x) => !x.disabled)
  if (b) b.click()
})
await sleep(3000)

const landed = await path()
check('returned to the same experience after signing in', /\/experiences\/browse\?experience=\d+/.test(landed), landed)
// The catalogue re-remembers the deep link on mount, so a refresh or a sign-out
// does not drop the member back on a generic list. It must still point at the
// same experience, not drift to some other page.
const after = await intended()
check('remembered intent still points at the same experience', after === '/experiences/browse?experience=1', String(after))

const drawerOpen = await page.evaluate(() =>
  /request|book|slot|sign in to the portal/i.test(document.body.innerText))
check('booking context still shown', drawerOpen)

console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed`)
await browser.close()
process.exit(results.every((r) => r.pass) ? 0 : 1)
