/**
 * Phase 1 — Like redirect.
 *
 * A logged-out visitor clicks "Like" on a public moment card. They must be sent
 * through auth and, afterwards, land back on that exact moment with it
 * highlighted and the like actually recorded — not on a generic dashboard.
 *
 * Runs both legs: the login path and the register path.
 */
import puppeteer from 'puppeteer-core'
import { execSync } from 'node:child_process'

const APP = 'http://localhost:5173'
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { console.log(`FAIL  ${m}`); process.exitCode = 1 }

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', (e) => console.log('   [pageerror]', String(e).slice(0, 160)))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const path = () => page.url().replace(APP, '')

async function reset() {
  // Clear, then reload: clearing after load leaves AuthContext holding a user in
  // memory, so requireAuth would treat the visitor as signed in and skip the
  // prompt entirely.
  await page.goto(`${APP}/`, { waitUntil: 'networkidle2' })
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
  await page.goto(`${APP}/`, { waitUntil: 'networkidle2' })
  await sleep(400)
}

/** The moment whose public card carries the given reaction count. */
async function publicMomentId() {
  return page.evaluate(async () => {
    const res = await fetch('/api/public/landing').then((r) => r.json())
    const list = res.moments || []
    return list.length ? String(list[0].id) : null
  })
}

// ─────────────────────────────────────────────────────────── login leg
async function loginLeg(email, password) {
  console.log('\n── login leg ─────────────────────────────')
  await reset()
  const momentId = await publicMomentId()
  if (!momentId) return FAIL('no public moments to test with')

  // 1. the public card offers a like affordance
  const hasLike = await page.evaluate(() =>
    [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Like'))
  hasLike ? PASS('public moment card has a "Like" button') : FAIL('no Like button on public cards')

  // 2. clicking it prompts instead of navigating
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Like')
    b?.click()
  })
  await sleep(900)
  const promptUp = await page.evaluate(() => !!document.querySelector('[role="dialog"]'))
  promptUp ? PASS('clicking Like raised the account prompt (did not just fail)')
           : FAIL('no auth prompt after clicking Like')

  const parked = await page.evaluate(() => sessionStorage.getItem('roadnet_pending_reaction'))
  parked ? PASS(`intended like parked :: ${parked}`)
         : FAIL('the like intent was not remembered')

  // 3. take the login leg through the prompt
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('[role="dialog"] button')]
      .find((x) => /already have an account/i.test(x.textContent))
    b?.click()
  })
  await sleep(900)
  const loginUrl = path()
  loginUrl.startsWith('/login')
    ? PASS(`prompt routed to sign-in :: ${loginUrl}`)
    : FAIL(`expected /login, got ${loginUrl}`)

  // 4. sign in (the login form has no stable name= on the identifier input,
  // so match it the way the rest of the suite does)
  await page.evaluate((e, p) => {
    const set = (el, v) => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const ins = [...document.querySelectorAll('input')]
    const id = ins.find((i) => /identifier|email|user/i.test(`${i.name} ${i.id} ${i.placeholder}`))
    const pw = ins.find((i) => i.type === 'password')
    if (id) set(id, e)
    if (pw) set(pw, p)
  }, email, password)
  await sleep(400)
  await page.evaluate(() => {
    const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[type=password]'))
    const b = f && [...f.querySelectorAll('button[type=submit]')].find((x) => !x.disabled)
    if (b) b.click()
  })
  await sleep(5000)

  // 5. back on the exact moment
  const landed = path()
  landed.includes(`/moments`) && landed.includes(`moment=${momentId}`)
    ? PASS(`returned to the same moment :: ${landed}`)
    : FAIL(`expected /moments?moment=${momentId}, got ${landed}`)

  const highlighted = await page.evaluate((id) => {
    const el = document.getElementById(`moment-${id}`)
    if (!el) return { found: false }
    const box = el.getBoundingClientRect()
    return {
      found: true,
      inViewport: box.top < window.innerHeight && box.bottom > 0,
      hasHighlight: /ring|shadow/.test(el.className),
    }
  }, momentId)
  highlighted.found && highlighted.inViewport
    ? PASS('the moment is on screen after the redirect')
    : FAIL(`moment not visible after redirect :: ${JSON.stringify(highlighted)}`)

  // 6. the like was actually applied, not just displayed
  await sleep(1200)
  // The api client injects the bearer token; a bare fetch does not, and
  // /api/moments is not public, so the header has to be added by hand here.
  const applied = await page.evaluate(async (id) => {
    const token = localStorage.getItem('roadnet_token')
    const res = await fetch('/api/moments', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
    const m = (res.moments || []).find((x) => String(x.id) === String(id))
    return m ? m.myReaction : null
  }, momentId)
  applied === '❤️'
    ? PASS('the intended like was recorded automatically after login')
    : FAIL(`like was not applied (myReaction=${applied})`)
}

// ───────────────────────────────────────────────────────── register leg
async function registerLeg() {
  console.log('\n── register leg ──────────────────────────')
  await reset()
  const momentId = await publicMomentId()
  if (!momentId) return FAIL('no public moments to test with')

  // choose the register leg from the prompt
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Like')
    b?.click()
  })
  await sleep(900)
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('[role="dialog"] button')]
      .find((x) => /create my account|create an account|sign up/i.test(x.textContent))
    b?.click()
  })
  await sleep(900)
  const regUrl = path()
  regUrl.startsWith('/register')
    ? PASS(`prompt routed to registration :: ${regUrl}`)
    : FAIL(`expected /register, got ${regUrl}`)

  const carried = await page.evaluate(() => sessionStorage.getItem('roadnet_intended_destination'))
  carried && carried.includes(`moment=${momentId}`)
    ? PASS(`register leg kept the destination :: ${carried}`)
    : FAIL(`destination lost on the register leg :: ${carried}`)

  const parked = await page.evaluate(() => sessionStorage.getItem('roadnet_pending_reaction'))
  parked ? PASS('like intent survived to the register leg') : FAIL('like intent lost on register leg')

  // ---- complete the whole registration, because the resume has to survive
  // ---- the OTP hop and the six-step setup wizard, not just the login hop.
  const password = 'Test@12345'
  // The register form uses name= attributes; type into them for real so the
  // debounced availability checks actually run.
  const typeInto = async (name, value) => {
    const sel = `input[name=${name}]`
    await page.click(sel, { clickCount: 3 })
    await page.type(sel, value, { delay: 12 })
  }
  const submit = () => page.evaluate(() => {
    const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('input[name=username]')) || document.querySelector('form')
    const b = f && [...f.querySelectorAll('button[type=submit]')].find((x) => !x.disabled)
    if (b) b.click()
    else if (f) f.requestSubmit()
  })

  // Letters only: the username validator rejects digits outright.
  const username = `rnlike${Math.random().toString(36).slice(2, 10).replace(/[0-9]/g, '') || 'abc'}`
  const email = `${username}@example.com`
  await typeInto('username', username)
  await typeInto('email', email)
  await typeInto('password', password)
  await typeInto('confirmPassword', password)
  // The username/email availability checks are debounced; give them time to
  // answer, otherwise submit stays blocked and the leg looks like a product bug.
  await sleep(3500)
  await submit()
  await sleep(5000)
  const atVerify = /verify|otp/i.test(path())
  atVerify
    ? PASS(`account created, sent to verification :: ${path()}`)
    : FAIL(`expected the verification step, got ${path()} :: ${(await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 300)}`)

  // the code only exists as a hash server-side, so recover it from the row
  let code = ''
  try {
    const out = execSync(`python3 /tmp/rn-otp.py ${email}`, { encoding: 'utf-8' })
    code = (out.match(/(\d{6})/) || [])[1] || ''
  } catch { /* reported below */ }
  code ? PASS('the emailed OTP was recovered') : FAIL('could not recover the OTP')

  const boxes = await page.$$('input')
  for (let i = 0; i < 6; i++) await boxes[i]?.type(code[i], { delay: 30 })
  await sleep(300)
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /verify|confirm/i.test(x.textContent) && !x.disabled)
    if (b) b.click()
  })
  await sleep(4500)
  page.url().includes('/setup')
    ? PASS('email verified, routed into the setup wizard')
    : FAIL(`expected /setup, got ${path()}`)

  // six wizard steps
  const files = await page.$$('input[type=file]')
  if (files.length) { await files[0].uploadFile('/tmp/rn-testimg/face1.jpg'); await sleep(6000) }
  const visited = []
  for (let i = 0; i < 12; i++) {
    if (!page.url().includes('/setup')) break
    const title = await page.evaluate(() => document.querySelector('h1')?.textContent || '')
    visited.push(title)
    await page.evaluate(() => {
      const t = document.querySelector('h1')?.textContent || ''
      const sels = [...document.querySelectorAll('select')]
      const btns = [...document.querySelectorAll('button[type=button]')]
      const setSel = (el, v) => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, v)
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }
      const setTxt = (el, v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }
      const pick = (re) => btns.filter((b) => re.test(b.textContent.trim()))[0] || null
      if (/photo/i.test(t)) return
      if (/personal/i.test(t)) {
        if (sels[0] && !sels[0].value) setSel(sels[0], [...sels[0].options].find((x) => x.value)?.value)
        if (sels[1] && !sels[1].value) setSel(sels[1], [...sels[1].options].find((x) => x.value)?.value)
        const dob = document.querySelector('input[type=date]')
        if (dob && !dob.value) setTxt(dob, '1995-05-05')
        if (sels[2] && !sels[2].value) setSel(sels[2], [...sels[2].options].find((x) => x.value)?.value)
      }
      if (/interest/i.test(t)) {
        pick(/^(Art|Music|Travel|Food|Culture|Nature|Photography)$/)?.click()
        pick(/^(Find a meaningful relationship|Meet new people|Make international connections|Discover experiences)$/)?.click()
      }
      if (/preference/i.test(t)) {
        pick(/^(Marriage|Serious relationship|Dating|Friendship|Companionship)$/)?.click()
        pick(/^(Local|National|Regional|Cross-Border|Intercontinental|Global)$/)?.click()
      }
      if (/language/i.test(t)) {
        const sel = document.querySelector('select')
        const o = sel && [...sel.options].find((x) => x.value)
        if (o) setSel(sel, o.value)
      }
    })
    await sleep(600)
    await submit()
    await sleep(2200)
  }
  // Distinct titles: a step legitimately re-renders when a click does not pass
  // validation, so the count of renders is not the count of steps completed.
  const distinctSteps = [...new Set(visited)]
  distinctSteps.length === 6
    ? PASS(`all six setup steps completed :: ${JSON.stringify(distinctSteps)}`)
    : FAIL(`wizard steps seen: ${JSON.stringify(visited)}`)

  await sleep(3500)
  const landed = path()
  landed.includes('/moments') && landed.includes(`moment=${momentId}`)
    ? PASS(`new member resumed onto the same moment :: ${landed}`)
    : FAIL(`expected /moments?moment=${momentId}, got ${landed}`)

  await sleep(1500)
  const applied = await page.evaluate(async (id) => {
    const token = localStorage.getItem('roadnet_token')
    const res = await fetch('/api/moments', { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json())
    const m = (res.moments || []).find((x) => String(x.id) === String(id))
    return m ? m.myReaction : null
  }, momentId)
  applied === '❤️'
    ? PASS('the like was recorded for the brand-new account too')
    : FAIL(`like not applied after registering (myReaction=${applied})`)
  console.log(`   (moment under test: ${momentId}, new member: ${email})`)
}

const email = process.argv[2]
const password = process.argv[3]

await loginLeg(email, password)
await registerLeg()

await browser.close()
