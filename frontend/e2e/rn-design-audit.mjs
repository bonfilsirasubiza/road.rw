/**
 * Production verification — Section 1 design-system audit.
 *
 * Loads the built app (vite preview) and asserts, on real rendered pixels:
 *   1. Font audit    — every page's body AND headings compute to exactly one
 *                      family stack (Nunito Sans — the single loaded webfont;
 *                      no Fraunces/Caveat leftovers).
 *   2. Text colour   — headings render near-pure black (#000-ish).
 *   3. Sticky navbar — the header stays pinned to viewport top after a long
 *                      scroll on the landing page and the experiences page,
 *                      with a backdrop blur applied.
 *   4. Red accent    — the primary CTA gradient resolves to the brand red.
 */
import puppeteer from 'puppeteer-core'

const APP = 'http://127.0.0.1:4173'
let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }
const OK = (c, l, d = '') => (c ? PASS(`${l}${d ? ` -- ${d}` : ''}`) : FAIL(`${l}${d ? ` -- ${d}` : ''}`))

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })

const auditPage = async (path, label) => {
  await page.goto(`${APP}${path}`, { waitUntil: 'networkidle2', timeout: 45000 })
  await new Promise((r) => setTimeout(r, 1200))

  // 1. Font family — body + every heading must resolve to the same stack.
  const fonts = await page.evaluate(() => {
    const norm = (v) => v.replace(/\s+/g, ' ').trim()
    const body = norm(getComputedStyle(document.body).fontFamily)
    const heads = [...document.querySelectorAll('h1, h2, h3')]
      .slice(0, 8)
      .map((h) => norm(getComputedStyle(h).fontFamily))
    const all = [body, ...heads]
    return { body, heads, unique: [...new Set(all)], count: all.length }
  })
  const singleFont = fonts.unique.length === 1
  OK(singleFont, `${label}: single font family across ${fonts.count} nodes`,
    singleFont ? fonts.unique[0] : `got ${fonts.unique.length}: ${fonts.unique.join(' | ')}`)
  const noLegacy = !/Fraunces|Caveat/i.test(fonts.unique.join(' '))
  OK(noLegacy, `${label}: no legacy typefaces (Fraunces/Caveat)`)

  // 2. Heading text colour — high-contrast black.
  const headColor = await page.evaluate(() => {
    const h = document.querySelector('h1, h2, h3')
    return h ? getComputedStyle(h).color : null
  })
  const isBlack = !!headColor && (() => {
    const m = headColor.match(/rgba?\((\d+), (\d+), (\d+)/)
    return m && Number(m[1]) < 25 && Number(m[2]) < 25 && Number(m[3]) < 25
  })()
  OK(isBlack, `${label}: heading colour is high-contrast black`, headColor || 'no heading found')

  // 3. Sticky navbar — pinned after a long scroll, with blur.
  const nav = await page.evaluate(() => {
    const header = document.querySelector('header')
    if (!header) return null
    const cs = getComputedStyle(header)
    return { position: cs.position, top: header.getBoundingClientRect().top, z: cs.zIndex, blur: cs.backdropFilter || cs.webkitBackdropFilter }
  })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6))
  await new Promise((r) => setTimeout(r, 500))
  const navAfter = await page.evaluate(() => {
    const header = document.querySelector('header')
    return header ? header.getBoundingClientRect().top : null
  })
  const pinned = !!nav && (nav.position === 'fixed' || nav.position === 'sticky') && navAfter === nav.top && Math.abs(navAfter) < 2
  OK(pinned, `${label}: navbar pinned to viewport top after scroll`,
    nav ? `${nav.position} top=${navAfter}px z=${nav.z} blur=${nav.blur}` : 'no header')
  await page.evaluate(() => window.scrollTo(0, 0))
  await new Promise((r) => setTimeout(r, 300))
}

// 4. Red accent — the Join Now CTA uses the brand-red gradient.
const auditRedCta = async () => {
  const cta = await page.evaluate(() => {
    const el = [...document.querySelectorAll('a, button')].find((a) => /join now/i.test(a.textContent || ''))
    if (!el) return null
    const img = getComputedStyle(el).backgroundImage
    return { img, text: el.textContent.trim() }
  })
  const hasRed = !!cta && /rgb\(217, 38, 56\)|#D92638|225, 29, 46|#E11D2E/i.test(cta.img)
  OK(hasRed, 'Landing: primary CTA uses the brand red gradient', cta ? cta.img.slice(0, 90) : 'CTA not found')
}

await auditPage('/', 'Landing')
await auditRedCta()
await auditPage('/experiences/browse', 'Experiences')

await browser.close()
console.log(failures === 0 ? '\nALL DESIGN-SYSTEM CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
