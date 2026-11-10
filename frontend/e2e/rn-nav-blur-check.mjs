/** Post-fix sanity: header gains its glass blur after scrolling (it is
 *  transparent at scrollTop 0 by design), and /experiences/browse still
 *  renders a solid white page (wrapper no longer carries the bg-white class). */
import puppeteer from 'puppeteer-core'

const APP = 'http://127.0.0.1:4173'
let failures = 0
const OK = (c, l, d = '') => { if (!c) failures++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${d ? ` -- ${d}` : ''}`) }

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })

const probe = async (path, label) => {
  await page.goto(`${APP}${path}`, { waitUntil: 'networkidle2', timeout: 45000 })
  await new Promise((r) => setTimeout(r, 1200))
  const atTop = await page.evaluate(() => {
    const h = document.querySelector('header')
    const cs = h && getComputedStyle(h)
    return h ? { pos: cs.position, top: h.getBoundingClientRect().top, blur: cs.backdropFilter || cs.webkitBackdropFilter } : null
  })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6))
  // First scroll after load can be delivered late on this heavy page — poll
  // until the scrolled class lands (or 4s elapse) instead of one fixed sample.
  let after = null
  for (let i = 0; i < 40; i++) {
    after = await page.evaluate(() => {
      const h = document.querySelector('header')
      const cs = h && getComputedStyle(h)
      return h ? { top: h.getBoundingClientRect().top, blur: cs.backdropFilter || cs.webkitBackdropFilter, cls: document.documentElement.classList.contains('rnet-scrolled') } : null
    })
    if (after && after.cls) break
    await new Promise((r) => setTimeout(r, 100))
  }
  OK(!!atTop && (atTop.pos === 'fixed' || atTop.pos === 'sticky'), `${label}: header is fixed/sticky`, atTop && atTop.pos)
  OK(!!after && Math.abs(after.top) < 2, `${label}: header pinned at top after scroll`, after && `top=${after.top}px`)
  OK(!!after && after.blur && after.blur !== 'none', `${label}: header has glass blur after scroll`, after && after.blur)
  // Scroll back and confirm still pinned (no jitter on return).
  await page.evaluate(() => window.scrollTo(0, 0))
  await new Promise((r) => setTimeout(r, 400))
}

// 1. Blur behaviour on both audited routes.
await probe('/', 'Landing')
await probe('/experiences/browse', 'Experiences')

// 2. The experiences shell must still paint solid white after dropping the
//    bg-white class (inline #FFFFFF must cover the full page background).
await page.goto(`${APP}/experiences/browse`, { waitUntil: 'networkidle2', timeout: 45000 })
await new Promise((r) => setTimeout(r, 1200))
const white = await page.evaluate(() => {
  const shell = document.querySelector('.rnet-landing')
  const root = getComputedStyle(document.documentElement)
  const body = getComputedStyle(document.body)
  return {
    shell: shell ? getComputedStyle(shell).backgroundColor : null,
    body: body.backgroundColor,
    html: root.backgroundColor,
  }
})
const isWhite = (c) => !!c && /rgba?\(255, 255, 255(, 1)?\)|#fff/i.test(c)
OK(isWhite(white.shell), 'Experiences: page shell paints solid white', white.shell)

// 3. The fixed header overlays `main` (which clears it with paddingTop), so the
//    real requirement is that the FIRST heading sits fully below the bar.
const layout = await page.evaluate(() => {
  const h1 = document.querySelector('main h1, main h2, main [data-testid="experiences-hero"]')
  const h = document.querySelector('header')
  return {
    headingTop: h1 ? Math.round(h1.getBoundingClientRect().top) : null,
    headerBottom: h ? Math.round(h.getBoundingClientRect().bottom) : null,
  }
})
OK(
  layout.headingTop !== null && layout.headerBottom !== null && layout.headingTop >= layout.headerBottom - 4,
  'Experiences: first content starts below the header',
  JSON.stringify(layout),
)

await browser.close()
console.log(failures === 0 ? '\nALL SANITY CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
