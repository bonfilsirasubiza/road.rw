import puppeteer from 'puppeteer-core'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://127.0.0.1:5173'
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--window-size=1600,1200'], protocolTimeout: 120000 })
const page = await browser.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 300)))

await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })

try {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2', timeout: 60000 })
  await page.type('input[name="identifier"]', 'ravi.sharma@example.com', { delay: 8 })
  await page.type('input[name="password"]', 'SeedPass123!', { delay: 8 })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 40000 }).catch(() => null),
    page.click('button[type="submit"]'),
  ])
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 40000 })
  await new Promise((r) => setTimeout(r, 2500))

  const report = await page.evaluate(() => {
    const doc = document.documentElement
    const aside = document.querySelector('aside')
    const asideButtons = aside ? [...aside.querySelectorAll('button')] : []
    const signOut = asideButtons.filter((b) => b.textContent.trim() === 'Sign Out').length
    const logoutBtn = asideButtons.filter((b) => /log out/i.test(b.textContent)).length
    const footerSettings = asideButtons.filter((b) => b.textContent.trim() === 'Settings').length
    const nav = aside ? aside.querySelector('nav') : null
    const asideText = aside ? aside.textContent : ''
    const groupLabels = ['Discover & Connect', 'Explore', 'My Account', 'Membership'].filter((g) => asideText.includes(g))

    const cards = [...document.querySelectorAll('main article')]
    const widths = [...new Set(cards.map((c) => Math.round(c.getBoundingClientRect().width)))]
    const coverBtn = cards.length ? cards[0].querySelector('button[aria-label^="View compatibility details"]') : null

    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      signOut, logoutBtn, footerSettings,
      navScroll: nav ? getComputedStyle(nav).overflowY : null,
      groupLabels, cardCount: cards.length, cardWidths: widths,
      hasCoverBtn: !!coverBtn,
    }
  })

  ok('NO horizontal overflow @1440', !report.overflow, `sw=${report.overflow}`)
  ok('Sidebar footer has exactly one Sign Out', report.signOut === 1, `signOut=${report.signOut}`)
  ok('Sidebar footer no duplicate Log out', report.logoutBtn === 0, `logOut=${report.logoutBtn}`)
  ok('Sidebar footer no duplicate Settings button', report.footerSettings === 0, `settings=${report.footerSettings}`)
  ok('Sidebar nav independently scrollable', report.navScroll === 'auto' || report.navScroll === 'scroll', String(report.navScroll))
  ok('Sidebar shows all 4 nav groups', report.groupLabels.length === 4, report.groupLabels.join(','))
  ok('Discover member cards render', report.cardCount > 0, `count=${report.cardCount}`)
  ok('Member cards equal width', report.cardWidths.length === 1, report.cardWidths.join(','))
  ok('Card cover has detail trigger', report.hasCoverBtn)

  // Regression: clicking the card cover must open the compatibility dialog (was onDetailSafe ReferenceError)
  let coverOpens = false
  try {
    await page.evaluate(() => {
      const card = document.querySelector('main article')
      const btn = card.querySelector('button[aria-label^="View compatibility details"]')
      btn.click()
    })
    await page.waitForFunction(() => {
      const d = document.querySelector('[role="dialog"]')
      return d && /Why this match/i.test(d.textContent)
    }, { timeout: 5000 })
    coverOpens = true
  } catch (e) { coverOpens = String(e).slice(0, 120) }
  ok('Clicking card cover opens compatibility dialog', coverOpens === true, String(coverOpens))

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await new Promise((r) => setTimeout(r, 600))
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
  ok('NO horizontal overflow @390', m.sw <= m.cw + 1, `${m.sw} <= ${m.cw}`)

  ok('No console/page errors', errors.length === 0, [...new Set(errors)].join(' | '))
} catch (e) {
  ok('PROBE runtime error', false, String(e).slice(0, 400))
}

await browser.close()
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}${r.extra ? `  -> ${r.extra}` : ''}`)
const fails = results.filter((r) => !r.pass).length
console.log(`\n${results.length - fails}/${results.length} checks passed`)
process.exit(fails ? 1 : 0)
