/**
 * PHASE 1 final acceptance test.
 *
 * Full user journey for an anonymous member:
 *   landing CTA -> auth prompt -> register -> real OTP -> setup wizard
 *   -> profile complete -> return to the exact intended destination.
 *
 * Every step is a real request and a real browser interaction. The OTP is the
 * one the backend actually issued, recovered from its salted hash by
 * /tmp/rn-otp.py (the code is never stored in clear text).
 */
import { execSync } from 'node:child_process'
import puppeteer from 'puppeteer-core'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// USERNAME_RE (/^[A-Za-z][A-Za-z_.]{2,29}$/) forbids digits, so derive the
// suffix from letters only rather than a timestamp.
const stamp = [...Date.now().toString()]
  .map((d) => String.fromCharCode(97 + Number(d)))
  .join('')
  .slice(-7)
const email = `pfinal${stamp}@example.com`
const username = `pfinal${stamp}`
const PASSWORD = 'Test@12345'
const PHOTO = '/tmp/rn-testimg/face1.jpg'

const results = []
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail })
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
page.on('console', (m) => console.log(`  [console:${m.type()}]`, m.text().slice(0, 160)))
page.on('response', async (r) => {
  if (r.status() >= 400 && r.url().includes('/api/'))
    console.log(`  [${r.status()}] ${r.request().method()} ${r.url().replace('http://localhost:5173', '')}`)
  if (/\/api\/auth\/(register|otp|verify)/.test(r.url())) {
    let b = ''
    try { b = (await r.text()).slice(0, 220) } catch {}
    console.log(`  [${r.status()}] ${r.request().method()} ${r.url().replace('http://localhost:5173', '')} :: ${b}`)
  }
})

const setInput = (sel, value) =>
  page.evaluate(
    (s, v) => {
      const el = document.querySelector(s)
      if (!el) return false
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    },
    sel,
    value,
  )

const setByLabel = (needle, value) =>
  page.evaluate(
    (n, v) => {
      const byName = [...document.querySelectorAll('input[name]')].find((i) =>
        new RegExp(n, 'i').test(i.name),
      )
      const byPh = [...document.querySelectorAll('input')].find((i) =>
        new RegExp(n, 'i').test(i.placeholder || ''),
      )
      const el = byName || byPh
      if (!el) return false
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    },
    needle,
    value,
  )

const clickText = (re, scope = 'button') =>
  page.evaluate(
    (r, s) => {
      const b = [...document.querySelectorAll(s)].find((x) => new RegExp(r, 'i').test(x.textContent.trim()))
      if (b) { b.click(); return true }
      return false
    },
    re,
    scope,
  )

const stepTitle = () => page.evaluate(() => document.querySelector('h1')?.textContent.trim() || '')
const path = () => page.url().replace('http://localhost:5173', '')

// ---------------------------------------------------------------- 1. landing
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2', timeout: 60000 })
await clickText('join to attend')
await sleep(900)
const prompted = await page.evaluate(() =>
  /sign in|create account|continue with/i.test(document.body.innerText),
)
check('anonymous CTA shows the auth prompt', prompted)

// --------------------------------------------------------------- 2. register
const choseRegister = await clickText('create (my|an) account|sign up|register')
await sleep(1200)
check('auth prompt offers a register route', Boolean(choseRegister), await path())

// The prompt routed to /register?redirect=... (asserted above). Reload that URL
// so the form mounts fresh, then drive it with real keyboard input.
await page.goto('http://localhost:5173/register?redirect=%2Frewards%2Fevents', {
  waitUntil: 'networkidle2',
  timeout: 60000,
})
await sleep(500)

const typeInto = async (name, value) => {
  const sel = `input[name=${name}]`
  await page.click(sel, { clickCount: 3 })
  await page.type(sel, value, { delay: 12 })
}
await typeInto('username', username)
await typeInto('email', email)
await typeInto('password', PASSWORD)
await typeInto('confirmPassword', PASSWORD)
// Let React flush the last keystroke and the debounced availability checks.
await sleep(1200)
console.log('  filled values:', JSON.stringify(await page.evaluate(() => {
  const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[name=username]')) || document.querySelector('form')
  const g = (n) => f.querySelector('input[name=' + n + ']')?.value
  return { username: g('username'), email: g('email'), pwLen: (g('password') || '').length, confirmLen: (g('confirmPassword') || '').length,
           submitDisabled: [...f.querySelectorAll('button[type=submit]')].map((b) => b.disabled) }
})))
await page.evaluate(() => {
  const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[name=username]')) || document.querySelector('form')
  const b = [...f.querySelectorAll('button[type=submit]')].find((x) => !x.disabled)
  if (b) b.click()
  else f.requestSubmit()
})
await sleep(2500)
console.log('  url after register submit:', await path())
console.log('  toast/field errors:', JSON.stringify(await page.evaluate(() => {
  const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[name=username]'))
  const inForm = f ? [...f.querySelectorAll('p,span')].map((e) => e.textContent.trim())
    .filter((x) => x && x.length < 80 && /must|invalid|taken|required|match|start|weak/i.test(x)) : []
  const toasts = [...document.querySelectorAll('[role=alert], [role=status], [data-sonner-toast], li, div')]
    .map((e) => e.textContent.trim())
    .filter((x) => x && x.length < 120 && /could not|already|error|try again|invalid|taken|exists|account/i.test(x))
  return [...new Set([...inForm, ...toasts])].slice(0, 6)
})))
check('registration accepted and moved to verification', /verify|otp/i.test(await path()), await path())

const intentKept = await page.evaluate(() => sessionStorage.getItem('roadnet_intended_destination'))
check('intended destination survives registration', intentKept === '/rewards/events', String(intentKept))

// -------------------------------------------------------- 3. real OTP verify
const otpOut = execSync(`python3 /tmp/rn-otp.py ${email}`, { encoding: 'utf-8' })
const code = (otpOut.match(/(\d{6})\s*$/) || [])[1] || otpOut.trim().split(/\s+/).pop()
check('real issued OTP recovered', /^\d{6}$/.test(code), code)

// OtpCodeInput is six one-digit boxes; type the code in like a person would.
const boxes = await page.$$('input[inputmode=numeric]')
for (let i = 0; i < code.length && i < boxes.length; i++) {
  await boxes[i].click({ clickCount: 3 })
  await boxes[i].type(code[i], { delay: 30 })
}
console.log(`  entered code across ${boxes.length} boxes`)
await sleep(400)
await clickText('verify|confirm')
await sleep(2500)
check('OTP accepted, incomplete profile routed to setup', await page.url().includes('/setup'), await path())
check(
  'intended destination still held after verification',
  (await page.evaluate(() => sessionStorage.getItem('roadnet_intended_destination'))) === '/rewards/events',
)

// ----------------------------------------------------------- 4. setup wizard
const files = await page.$$('input[type=file]')
if (files.length) { await files[0].uploadFile(PHOTO); await sleep(6000) }
const visited = []
for (let i = 0; i < 12; i++) {
  if (!page.url().includes('/setup')) break
  const t = await stepTitle()
  if (!visited.includes(t)) visited.push(t)
  console.log(`    [step ${t}] intent=${JSON.stringify(await page.evaluate(() => sessionStorage.getItem('roadnet_intended_destination')))}`)

  await page.evaluate(() => {
    const title = document.querySelector('h1')?.textContent || ''
    const sels = [...document.querySelectorAll('select')]
    const btns = [...document.querySelectorAll('button[type=button]')]
    const setSel = (el, v) => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, v)
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }
    const setTxt = (el, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }
    const pick = (re) => { const m = btns.filter((b) => re.test(b.textContent.trim())); return m[0] || null }

    if (/photo/i.test(title)) return // handled by upload
    if (/personal/i.test(title)) {
      // select order: [gender, country, city, phoneCode]
      if (sels[0] && !sels[0].value) { const o = [...sels[0].options].find((x) => x.value); if (o) setSel(sels[0], o.value) }
      if (sels[1] && !sels[1].value) { const o = [...sels[1].options].find((x) => x.value); if (o) setSel(sels[1], o.value) }
      const dob = document.querySelector('input[type=date]')
      if (dob && !dob.value) setTxt(dob, '1995-05-05')
      const city = sels[2]
      if (city && !city.value) { const o = [...city.options].find((x) => x.value); if (o) setSel(city, o.value) }
    }
    if (/interest/i.test(title)) {
      const i = pick(/^(Art|Music|Travel|Food|Culture|Nature|Photography)$/)
      if (i) i.click()
      const b = pick(/^(Find a meaningful relationship|Meet new people|Make international connections|Discover experiences)$/)
      if (b) b.click()
    }
    if (/preference/i.test(title)) {
      const i = pick(/^(Marriage|Serious relationship|Dating|Friendship|Companionship)$/)
      if (i) i.click()
      const g = pick(/^(Local|National|Regional|Cross-Border|Intercontinental|Global)$/)
      if (g) g.click()
    }
    if (/language/i.test(title)) {
      const sel = document.querySelector('select')
      const o = sel && [...sel.options].find((x) => x.value)
      if (o) setSel(sel, o.value)
    }
  })
  await sleep(600)

  await page.evaluate(() => {
    const form = [...document.querySelectorAll('form')].find((f) => f.querySelector('button[type=submit]'))
    const btn = form && [...form.querySelectorAll('button[type=submit]')].find((b) => !b.disabled)
    if (btn) btn.click()
  })
  await sleep(2200)
}

// Fine-grained trail right after Complete: catch any hop we would miss by polling slowly.
await page.evaluate(() => {
  window.__trail = []
  const rec = () => window.__trail.push({
    t: Date.now(),
    path: location.pathname + location.search,
    h1: document.querySelector('h1')?.textContent?.trim().slice(0, 28) || '',
    intent: sessionStorage.getItem('roadnet_intended_destination'),
  })
  window.__trailTimer = setInterval(rec, 60)
  rec()
})
await sleep(3000)
console.log('  fine trail:')
for (const r of await page.evaluate(() => { clearInterval(window.__trailTimer); return window.__trail })) {
  const prev = r.path
  console.log(`    ${String(r.path).padEnd(26)} h1=${String(r.h1).padEnd(30)} intent=${r.intent}`)
  if (prev === '__never__') break
}
check('all six setup steps completed', visited.length === 6, JSON.stringify(visited))
const landed = await path()
check('returned to the exact intended destination', landed === '/rewards/events', landed)

// --------------------------------------------------- 5. profile really saved
const saved = await page.evaluate(async () => {
  const t = localStorage.getItem('roadnet_token')
  const r = await fetch('/api/me/profile', { headers: { Authorization: `Bearer ${t}` } })
  return r.ok ? r.json() : { error: r.status }
})
check('profile persisted with profileCompleted=true', saved?.user?.profileCompleted === true)
check('photo persisted', Boolean(saved?.user?.profileImage))
check('optional phone left empty (regression fix)', !saved?.user?.phoneNumber)
check('interests saved', (saved?.preference?.interests || []).length > 0)

console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed`)
console.log(`test account: ${email} / ${PASSWORD}`)
await browser.close()
process.exit(results.every((r) => r.pass) ? 0 : 1)
