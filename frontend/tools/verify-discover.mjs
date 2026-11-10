import puppeteer from 'puppeteer-core'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const BASE = 'http://localhost:5173'
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--window-size=1600,1200'] })
const page = await browser.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 300)))

await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })

try {
  // Login (set values directly, then submit)
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2', timeout: 30000 })
  await page.evaluate(() => {
    const inputs = [...document.querySelectorAll('input')]
    const email = inputs.find((i) => i.type !== 'password' && i.type !== 'checkbox')
    const pass = inputs.find((i) => i.type === 'password')
    if (email) {
      email.value = 'ravi.sharma@example.com'
      email.dispatchEvent(new Event('input', { bubbles: true }))
    }
    if (pass) {
      pass.value = 'SeedPass123!'
      pass.dispatchEvent(new Event('input', { bubbles: true }))
    }
  })
  await Promise.all([
    page.waitForFunction(() => location.pathname.includes('discover'), { timeout: 30000 }).catch(() => {}),
    page.click('button[type="submit"]')
  ])

  await page.waitForFunction(() => document.querySelector('#discover-results'), { timeout: 30000 })
  await new Promise((r) => setTimeout(r, 2500))

  const report = await page.evaluate(() => {
    const doc = document.documentElement
    const overflow = () => doc.scrollWidth > doc.clientWidth + 1

    const heroEls = [
      ...document.querySelectorAll('section[aria-label="Featured community photos"]')
    ]
    const hero = heroEls[0]
    const heroImg = hero ? hero.querySelector('div.relative.h-44') : null
    const heroHeadline = hero ? hero.querySelector('h1') : null
    const startBtn = hero ? [...hero.querySelectorAll('button')].find((b) => b.textContent.includes('Start Exploring')) : null

    const memberCards = [...document.querySelectorAll('article')]
    const widths = [...new Set(memberCards.map((c) => Math.round(c.getBoundingClientRect().width)))]
    const viewProfilePills = memberCards.filter((c) => c.textContent.includes('View profile')).length

    const interestTiles = [...document.querySelectorAll('button[aria-label^="Explore"]')]

    const communityLink = [...document.querySelectorAll('a[href^="/experiences/browse/"]')]

    const promo = [...document.querySelectorAll('section')].find((s) => s.textContent.includes('Special Connections for a Brighter Future'))
    const pitchImage = promo ? [...promo.querySelectorAll('img')].filter((i) => !i.classList.contains('hidden') && getComputedStyle(i).display !== 'none') : []

    const brokenImgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(0, 90))

    const headings = [...document.querySelectorAll('h1,h2')].map((h) => h.textContent.trim())

    return {
      url: location.href,
      width: doc.clientWidth,
      scrollWidth: doc.scrollWidth,
      overflow: overflow(),
      overflowX: getComputedStyle(doc).overflowX,
      memberCardCount: memberCards.length,
      memberCardWidths: widths,
      viewProfilePills,
      heroPresent: !!hero,
      heroHeadline: heroHeadline ? heroHeadline.textContent.trim() : null,
      heroImageBandHeight: heroImg ? Math.round(heroImg.getBoundingClientRect().height) : null,
      startExploring: !!startBtn,
      interestTiles: interestTiles.length,
      interestTileHeights: [...new Set(interestTiles.map((t) => Math.round(t.getBoundingClientRect().height)))],
      communityCards: communityLink.length,
      communityTitles: communityLink.slice(0, 3).map((a) => a.querySelector('h3')?.textContent.trim()),
      promoPresent: !!promo,
      promoImageCount: pitchImage.length,
      brokenImages: brokenImgs,
      headings
    }
  })

  for (const [k, v] of Object.entries(report)) results.push({ name: 'ui:' + k, pass: true, extra: JSON.stringify(v) })
  ok('NO horizontal overflow @1440', !report.overflow)
  ok('NO broken images', report.brokenImages.length === 0, report.brokenImages.join(', '))
  ok('No console errors', errors.length === 0, errors.join(' | '))
  ok('Hero headline present', report.heroHeadline === 'Discover Amazing People Nearby', report.heroHeadline)
  ok('Hero image band compact (<=240px)', report.heroImageBandHeight <= 240, report.heroImageBandHeight)
  ok('Member cards equal width', report.memberCardWidths.length === 1, report.memberCardWidths.join(','))
  ok('View profile pills on member cards', report.viewProfilePills === report.memberCardCount)
  ok('Interest tiles uniform height', report.interestTileHeights.length === 1, report.interestTileHeights.join(','))
  ok('Community & events cards linked', report.communityCards > 0)
  ok('Community cards have titles', report.communityTitles.every((t) => t && t.length > 0))
  ok('Promo present with image', report.promoPresent && report.promoImageCount > 0)

  // Interactions
  const interactions = {}

  try {
    await page.evaluate(async () => {
      const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Start Exploring'))
      btn.click()
      await new Promise((r) => setTimeout(r, 900))
      const el = document.querySelector('#discover-results')
      const rect = el.getBoundingClientRect()
      window.__targetY = rect.top
    })
    interactions.heroScroll = (await page.evaluate(() => window.__targetY)) < 700
  } catch (e) { interactions.heroScroll = String(e) }

  try {
    await page.evaluate(async () => {
      const card = [...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'View profile')
      card.click()
      await new Promise((r) => setTimeout(r, 1600))
    })
    interactions.profileNav = (await page.evaluate(() => location.pathname)).startsWith('/member/')
  } catch (e) { interactions.profileNav = String(e) }

  if (interactions.profileNav === true) {
    await page.goBack({ waitUntil: 'networkidle2' })
    await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
  }

  try {
    await page.evaluate(async () => {
      const tile = document.querySelector('button[aria-label^="Explore"]')
      tile.click()
      await new Promise((r) => setTimeout(r, 1500))
    })
    interactions.interestNav = (await page.evaluate(() => location.pathname)) !== '/discover'
  } catch (e) { interactions.interestNav = String(e) }

  await page.goBack({ waitUntil: 'networkidle2' }).catch(() => {})
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 }).catch(() => {})

  try {
    await page.evaluate(async () => {
      const link = document.querySelector('a[href^="/experiences/browse/"]')
      link.click()
      await new Promise((r) => setTimeout(r, 1500))
    })
    interactions.eventNav = (await page.evaluate(() => location.pathname)).startsWith('/experiences/browse/')
  } catch (e) { interactions.eventNav = String(e) }

  ok('Interaction: hero CTA scrolls to results', typeof interactions.heroScroll === 'boolean' ? interactions.heroScroll : false)
  ok('Interaction: View profile -> /member/:id', interactions.profileNav === true, String(interactions.profileNav))
  ok('Interaction: interest tile navigates', interactions.interestNav === true, String(interactions.interestNav))
  ok('Interaction: event card -> /experiences/browse/:id', interactions.eventNav === true, String(interactions.eventNav))

  // Responsive @390
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await page.goto(BASE + '/discover', { waitUntil: 'networkidle2' }).catch(() => {})
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
  await new Promise((r) => setTimeout(r, 1200))
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
  ok('NO horizontal overflow @390', m.sw <= m.cw + 1, `${m.sw} <= ${m.cw}`)

  const extraErrs = errors.slice()
  ok('No console errors after interactions', extraErrs.length === 0, extraErrs.join(' | '))
} catch (e) {
  ok('PROBE runtime error', false, String(e).slice(0, 400))
}

await browser.close()

for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}${r.extra ? `  -> ${r.extra}` : ''}`)
const fails = results.filter((r) => !r.pass).length
console.log(`\n${results.length - fails}/${results.length} checks passed`)
process.exit(fails ? 1 : 0)