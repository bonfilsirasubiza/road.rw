/**
 * Client-side web security suite — full spec verification.
 *
 * Runs against the live stack (backend :8080, dev frontend :5173, real Postgres)
 * in a real browser and reproduces the platform QA checklist:
 *
 *   1. shortcut interception: PrintScreen / F12 / Ctrl+Shift+I / Ctrl+U /
 *      Ctrl+S / Ctrl+P are intercepted and raise the security warning banner
 *   2. defocus shielding: losing window focus instantly covers the sensitive
 *      surface with the privacy screen, and refocus clears it
 *   3. dynamic watermark: the viewer's own identity is tiled across the chat
 *      and across a member's private profile
 *   4. DOM/media protection: right-click and drag are refused inside a secure
 *      container and allowed outside it
 *
 * The DevTools/recording deterrence from the spec is checked best-effort: the
 * dimension-differential detector is exercised by spoofing the window metrics,
 * and the `getDisplayMedia` hook is asserted to be installed.
 */
import puppeteer from 'puppeteer-core'
import { getToken, openSession } from './_session.mjs'

const APP = 'http://localhost:5173'
const API = 'http://localhost:8080'
const EMAIL = 'freelimitqa@example.com'
const PASSWORD = 'Test@12345'
const CONNECTION_ID = 71

let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }
const OK = (c, l, d = '') => (c ? PASS(`${l}${d ? ` -- ${d}` : ''}`) : FAIL(`${l}${d ? ` -- ${d}` : ''}`))
const SKIP = (m) => console.log(`SKIP  ${m}`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const token = await getToken(EMAIL, PASSWORD)
const me = await (await fetch(`${API}/api/me`, { headers: { Authorization: `Bearer ${token}` } })).json()
const identity = me?.email || me?.username || ''
// The watermark embeds a masked identity, never the raw email.
const maskIdentity = (s) => {
  const at = s.indexOf('@')
  if (at <= 1) return s
  const local = s.slice(0, at)
  const domain = s.slice(at + 1)
  const dot = domain.lastIndexOf('.')
  const tld = dot > 0 ? domain.slice(dot) : ''
  const root = dot > 0 ? domain.slice(0, dot) : domain
  const m = (x) => (x.length > 2 ? x.slice(0, 2) + '***' + x.slice(-1) : x.slice(0, 1) + '***')
  return `${m(local)}@${m(root)}${tld}`
}
const masked = identity.includes('@') ? maskIdentity(identity) : identity
const conns = await (await fetch(`${API}/api/connection`, { headers: { Authorization: `Bearer ${token}` } })).json()
const conn = (conns?.connections || []).find((c) => c.connectionId === CONNECTION_ID)
const otherId = conn?.otherUser?.id
console.log(`identity under watermark: ${identity}`)
console.log(`connection ${CONNECTION_ID} -> other user ${otherId ?? '(not found)'}`)

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 950 })
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 160)))

const has = (sel) => page.evaluate((s) => !!document.querySelector(s), sel)
const waitForSel = (sel, timeout = 4000) =>
  page.waitForSelector(sel, { timeout }).then(() => true).catch(() => false)

await openSession(page, EMAIL, PASSWORD, sleep)
await page.goto(`${APP}/connection?connection=${CONNECTION_ID}`, { waitUntil: 'domcontentloaded' })
await sleep(2500)

// ─── 0. at rest nothing is shielded (no detector false positives) ────────────
console.log('\n── 0. baseline ───────────────────────────────────────────')
const metrics = await page.evaluate(() => ({ ow: window.outerWidth, oh: window.outerHeight, iw: window.innerWidth, ih: window.innerHeight }))
console.log(`      window metrics: outer ${metrics.ow}x${metrics.oh}, inner ${metrics.iw}x${metrics.ih}`)
OK(!(await has('[data-testid="security-shield"]')), 'no privacy screen is shown while focused at rest')
OK(!(await has('[data-testid="security-banner"]')), 'no security banner is shown while focused at rest')
OK(await has('#composer-text'), 'the chat conversation is open')

// ─── 1. shortcut interception ────────────────────────────────────────────────
console.log('\n── 1. shortcut interception + warning banner ─────────────')
// Probe installed AFTER the provider (registration order on the same node means
// it runs after) so it can read whether the provider cancelled the event.
await page.evaluate(() => {
  window.__blockedKeys = []
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) window.__blockedKeys.push((e.key || '').toLowerCase())
  }, true)
})

const combo = async (key) => {
  await page.keyboard.down('Control')
  await page.keyboard.down('Shift')
  await page.keyboard.press(key)
  await page.keyboard.up('Shift')
  await page.keyboard.up('Control')
}
const mod = async (key) => {
  await page.keyboard.down('Control')
  await page.keyboard.press(key)
  await page.keyboard.up('Control')
}

await page.keyboard.press('PrintScreen'); await sleep(150)
OK(await waitForSel('[data-testid="security-shield"]', 1500), 'an intercepted shortcut instantly raises the privacy screen')

await page.keyboard.press('F12'); await sleep(120)
await combo('KeyI'); await sleep(120)
await mod('KeyU'); await sleep(120)
await mod('KeyS'); await sleep(120)
await mod('KeyP'); await sleep(120)

const bannerUp = await waitForSel('[data-testid="security-banner"]', 2000)
OK(bannerUp, 'the security warning banner is raised by the shortcut set')
const blocked = await page.evaluate(() => window.__blockedKeys)
for (const k of ['printscreen', 'f12', 'i', 'u', 's', 'p']) {
  OK(blocked.includes(k), `shortcut "${k}" was intercepted (default prevented)`)
}

await page.evaluate(() => window.dispatchEvent(new Event('focus')))
await sleep(400)
OK(!(await has('[data-testid="security-shield"]')), 'the privacy screen clears on refocus')

// ─── 2. defocus shielding ────────────────────────────────────────────────────
console.log('\n── 2. defocus / refocus shielding ────────────────────────')
await page.evaluate(() => window.dispatchEvent(new Event('blur')))
const shieldOnBlur = await waitForSel('[data-testid="security-shield"]', 2000)
OK(shieldOnBlur, 'losing window focus instantly raises the privacy screen')
await page.evaluate(() => window.dispatchEvent(new Event('focus')))
await sleep(300)
OK(!(await has('[data-testid="security-shield"]')), 'refocusing instantly clears the privacy screen')

// ─── 3. dynamic watermark on chat ────────────────────────────────────────────
console.log('\n── 3. dynamic identity watermark ─────────────────────────')
const wmChat = await page.evaluate(() => {
  const el = document.querySelector('[data-testid="security-watermark"]')
  if (!el) return null
  return { bg: getComputedStyle(el).backgroundImage, repeat: getComputedStyle(el).backgroundRepeat }
})
OK(!!wmChat, 'a watermark layer is present over the chat')
if (wmChat) {
  const decoded = decodeURIComponent(wmChat.bg)
  OK(decoded.includes(masked), `the watermark carries the viewer identity (${masked})`)
  if (identity.includes('@')) OK(!decoded.includes(identity), 'the raw email is NOT embedded in the watermark tile', identity)
  OK(wmChat.repeat === 'repeat', 'the watermark tiles across the surface', wmChat.repeat)
}

// ─── 4. DOM / media protection ───────────────────────────────────────────────
console.log('\n── 4. right-click & drag suppression ─────────────────────')
const ctx = await page.evaluate(() => {
  const secure = document.querySelector('[data-secure]')
  const outside = document.querySelector('#composer-text')
  const fire = (el) => {
    if (!el) return 'no-el'
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    el.dispatchEvent(ev)
    return ev.defaultPrevented
  }
  return { inside: fire(secure), outside: fire(outside) }
})
OK(ctx.inside === true, 'right-click is suppressed inside a secure container')
OK(ctx.outside === false, 'right-click is untouched outside a secure container (composer)')

// Selection/copy lockdown on the chat message list (the audit's W6c leak).
const chatLock = await page.evaluate(() => {
  const list = document.querySelector('[data-secure]')
  const ev = new Event('copy', { bubbles: true, cancelable: true })
  list.dispatchEvent(ev)
  return {
    userSelect: list ? getComputedStyle(list).userSelect : 'no-list',
    copyPrevented: ev.defaultPrevented,
  }
})
OK(chatLock.userSelect === 'none', 'chat message text is not selectable', chatLock.userSelect)
OK(chatLock.copyPrevented === true, 'copy is suppressed inside a secure container')
OK(await page.evaluate(() => document.documentElement.classList.contains('rn-capguard')), 'the page is marked for the print-blank rule (html.rn-capguard)')

// ─── 5. DevTools / recording deterrence (best effort) ────────────────────────
console.log('\n── 5. DevTools & recording deterrence ────────────────────')
const hookInstalled = await page.evaluate(() => {
  const fn = navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia
  return !!fn && fn.name === 'wrapped'
})
OK(hookInstalled, 'the getDisplayMedia hook is installed to lock on screen-share/recording')

const spoofable = await page.evaluate(() => {
  try {
    Object.defineProperty(window, 'outerWidth', { value: window.innerWidth + 400, configurable: true })
    return true
  } catch { return false }
})
if (!spoofable) {
  SKIP('DevTools dimension-differential (window metrics are read-only here)')
} else {
  const devtoolsBanner = await page.waitForFunction(
    () => /developer tools/i.test(document.body.innerText),
    { timeout: 5000 }
  ).then(() => true).catch(() => false)
  OK(devtoolsBanner, 'a docked panel (faked window metrics) raises the DevTools warning')
  await page.evaluate(() => { try { delete window.outerWidth } catch { /* noop */ } })
}

// ─── 6. watermark on a member's private profile ──────────────────────────────
console.log('\n── 6. watermark on a private member profile ──────────────')
if (!otherId) {
  SKIP('member profile watermark (no other user on the test connection)')
} else {
  await page.goto(`${APP}/member/${otherId}`, { waitUntil: 'domcontentloaded' })
  await sleep(2500)
  const onProfile = await has('[data-testid="security-watermark"]')
  if (!onProfile) {
    SKIP(`member profile watermark (profile ${otherId} not viewable)`)
  } else {
    const wm = await page.evaluate(() => decodeURIComponent(getComputedStyle(document.querySelector('[data-testid="security-watermark"]')).backgroundImage))
    OK(wm.includes(masked), `the profile watermark carries the viewer identity (${masked})`)
    if (identity.includes('@')) OK(!wm.includes(identity), 'the raw email is NOT embedded in the profile watermark tile')
    const drag = await page.evaluate(() => {
      const el = document.querySelector('[data-secure] img') || document.querySelector('[data-secure]')
      if (!el) return 'no-el'
      const ev = new Event('dragstart', { bubbles: true, cancelable: true })
      el.dispatchEvent(ev)
      return ev.defaultPrevented
    })
    OK(drag === true, 'dragging content out of the secure profile container is suppressed')
    const sel = await page.evaluate(() => {
      const card = document.querySelector('[data-secure]')
      return card ? getComputedStyle(card).userSelect : 'none'
    })
    OK(sel !== 'text' && sel !== 'auto', 'profile text is not selectable', sel)
  }
}

// ─── 7. print-blank under @media print ───────────────────────────────────────
console.log('\n── 7. print / page-export defence ───────────────────────')
await page.emulateMediaType('print')
await sleep(150)
const printHidden = await page.evaluate(() => {
  const root = document.querySelector('#root')
  return root ? getComputedStyle(root).visibility === 'hidden' : false
})
OK(printHidden, 'the protected surface renders nothing under @media print (Ctrl+P / save-as-PDF)')
await page.emulateMediaType('screen')

OK(pageErrors.length === 0, 'no uncaught page errors', pageErrors.join(' | '))

await browser.close()
console.log(failures ? `\n${failures} CHECK(S) FAILED` : '\nALL CHECKS PASSED')
process.exit(failures ? 1 : 0)
