/**
 * Phase 3 — Sticky portal header.
 *
 * The shell pins the viewport (h-dvh + overflow-hidden) and gives each page its
 * own scroll container, so "is the navbar sticky" has to be measured rather than
 * read off a class name.
 *
 * Two traps this avoids:
 *  - scrollHeight > clientHeight does not mean an element can scroll. With
 *    overflow:visible the extra height just overflows, and scrollTop stays 0.
 *  - Bounding boxes lie about occlusion. A tall card scrolled past the header
 *    still has a rect spanning it while main's overflow clips the paint. So the
 *    occlusion check hit-tests the middle of the header band instead.
 */
import puppeteer from 'puppeteer-core'

const APP = 'http://localhost:5173'
const EMAIL = 'phase1test@example.com'
const PASSWORD = 'Test@12345'

let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }

// Runs inside the page. An element only counts if it can genuinely scroll.
const FIND_SCROLLER = `(function () {
  var els = [].slice.call(document.querySelectorAll('main, div, section'))
  return els.filter(function (el) {
    var o = getComputedStyle(el)
    var canScroll = /auto|scroll|overlay/.test(o.overflowY + ' ' + o.overflow)
    return canScroll && el.scrollHeight - el.clientHeight > 60
  }).sort(function (a, b) {
    return (a.scrollHeight - a.clientHeight) - (b.scrollHeight - b.clientHeight)
  })[0] || document.scrollingElement
})()`

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

await page.setViewport({ width: 1440, height: 900 })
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

const probe = async (route, label) => {
  await page.goto(`${APP}${route}`, { waitUntil: 'domcontentloaded' })
  await sleep(3000)

  const before = await page.evaluate(`(function () {
    var h = document.querySelector('header')
    if (!h) return null
    var b = h.getBoundingClientRect()
    var s = ${FIND_SCROLLER}
    return {
      top: Math.round(b.top),
      width: Math.round(b.width),
      height: Math.round(b.height),
      isWindow: s === document.scrollingElement,
      room: s === document.scrollingElement
        ? document.documentElement.scrollHeight - document.documentElement.clientHeight
        : s.scrollHeight - s.clientHeight,
    }
  })()`)

  if (!before) { FAIL(`${label}: no <header> rendered`); return }
  if (before.width === 0 || before.height === 0) { FAIL(`${label}: header collapsed to ${before.width}x${before.height}`); return }
  if (before.room < 60) {
    PASS(`${label}: header stable (only ${before.room}px to scroll)`)
    return
  }

  await page.evaluate(`(function () {
    var s = ${FIND_SCROLLER}
    if (s === document.scrollingElement) window.scrollTo(0, 900)
    else s.scrollTop = 900
  })()`)
  await sleep(900)

  const after = await page.evaluate(`(function () {
    var h = document.querySelector('header')
    var b = h.getBoundingClientRect()
    var s = ${FIND_SCROLLER}
    var y = b.top > 0 ? Math.round(b.top + b.height / 2) : -1
    var hit = y > 0 ? document.elementFromPoint(Math.round(b.left + b.width / 2), y) : null
    return {
      top: Math.round(b.top),
      scrolled: s === document.scrollingElement ? Math.round(window.scrollY) : Math.round(s.scrollTop),
      paintedTag: hit ? hit.tagName.toLowerCase() : null,
      paintedIsHeader: hit ? !!hit.closest('header') : true,
    }
  })()`)

  if (after.scrolled < 50) {
    FAIL(`${label}: nothing scrolled, so the check is meaningless`)
    return
  }
  const drift = Math.abs(after.top - before.top)
  const scroller = before.isWindow ? 'window' : 'inner'
  if (drift <= 4) PASS(`${label}: header holds (${scroller} scrolled ${after.scrolled}px, top ${before.top}->${after.top})`)
  else FAIL(`${label}: header drifted ${drift}px (${scroller} scrolled ${after.scrolled}px, top ${before.top}->${after.top})`)
  if (after.paintedIsHeader) PASS(`${label}: header is topmost, nothing paints over it`)
  else FAIL(`${label}: <${after.paintedTag}> paints over the header`)
}

for (const r of ['/moments', '/discover', '/profile', '/hubs', '/subscription', '/wallet',
  '/experiences/browse', '/roadmanager', '/notifications', '/settings', '/connection?connection=68']) {
  await probe(r, `desktop ${r}`)
}
await page.setViewport({ width: 768, height: 1024 })
await probe('/moments', 'tablet moments')
await page.setViewport({ width: 390, height: 844 })
await probe('/moments', 'mobile moments')
await probe('/discover', 'mobile discover')
await probe('/connection?connection=68', 'mobile chat')

await browser.close()
console.log(failures ? `\n${failures} CHECK(S) FAILED` : '\nALL CHECKS PASSED')
process.exit(failures ? 1 : 0)
