import puppeteer from 'puppeteer-core'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://127.0.0.1:5173'
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--window-size=1700,1200'], protocolTimeout: 120000 })
const page = await browser.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 300)))

async function login(width) {
  await page.setViewport({ width, height: 1000, deviceScaleFactor: 1 })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('input[name="identifier"]', { timeout: 40000 })
  await page.type('input[name="identifier"]', 'ravi.sharma@example.com', { delay: 5 })
  await page.type('input[name="password"]', 'SeedPass123!', { delay: 5 })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 40000 }).catch(() => null),
    page.click('button[type="submit"]'),
  ])
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 40000 })
  await new Promise((r) => setTimeout(r, 2500))
}

async function waitRail(token, timeout = 15000) {
  await page
    .waitForFunction(
      (tok) => [...document.querySelectorAll('aside')].some((a) => a.textContent.includes(tok)),
      { timeout },
      token,
    )
    .catch(() => {})
}

async function waitRailSelector(selector, timeout = 15000) {
  await page.waitForFunction((sel) => !!document.querySelector(`aside ${sel}`), { timeout }, selector).catch(() => {})
}

try {
  await login(1600)
  await waitRail('Rewards summary')
  await waitRail('Suggested communities')

  const report = await page.evaluate(() => {
    const doc = document.documentElement
    const rail = [...document.querySelectorAll('aside')].find((a) => a.textContent.includes('Quick actions') && a.textContent.includes('Rewards summary'))
    const railText = rail ? rail.textContent : ''
    const cards = rail ? [...rail.children] : []
    const images = rail ? [...rail.querySelectorAll('img')] : []
    const links = rail ? [...rail.querySelectorAll('a')] : []
    return {
      railVisible: !!rail && getComputedStyle(rail).display !== 'none',
      railWidth: rail ? Math.round(rail.getBoundingClientRect().width) : 0,
      cardCount: cards.length,
      hasCompatibility: railText.includes('Top match') && railText.includes('compatibility'),
      hasQuick: railText.includes('Complete profile') && railText.includes('Create a story'),
      hasComms: railText.includes('Suggested communities') && railText.includes('members'),
      hasActs: railText.includes('activities') || railText.includes('Activities'),
      hasRewards: railText.includes('Rewards summary') && railText.includes('Wallet'),
      images: images.length,
      brokenImages: images.filter((i) => i.complete && i.naturalWidth === 0).length,
      linkCount: links.length,
      overflow: doc.scrollWidth > doc.clientWidth + 1,
    }
  })

  ok('Right rail visible @1600', report.railVisible)
  ok('Rail width ~288px', report.railWidth >= 260 && report.railWidth <= 300, String(report.railWidth))
  ok('Compatibility overview card', report.hasCompatibility)
  ok('Quick actions card (profile/prefs/story)', report.hasQuick)
  ok('Suggested communities card', report.hasComms)
  ok('Upcoming activities card', report.hasActs)
  ok('Rewards summary card', report.hasRewards)
  ok('Rail has thumbnails', report.images >= 2, String(report.images))
  ok('No broken thumbnails', report.brokenImages === 0, String(report.brokenImages))
  ok('NO horizontal overflow @1600', !report.overflow)

  // View matches anchor scrolls to results
  let anchorWorks = false
  try {
    await page.evaluate(() => {
      const rail = [...document.querySelectorAll('aside')].find((a) => a.textContent.includes('Rewards summary'))
      const a = [...rail.querySelectorAll('a')].find((x) => x.textContent.includes('View matches'))
      a.click()
    })
    await new Promise((r) => setTimeout(r, 900))
    anchorWorks = await page.evaluate(() => {
      const el = document.querySelector('#discover-results')
      const r = el.getBoundingClientRect()
      return location.hash === '#discover-results' && r.top >= -10 && r.top < window.innerHeight
    })
  } catch (e) { anchorWorks = String(e).slice(0, 120) }
  ok('View matches scrolls to results', anchorWorks === true, String(anchorWorks))

  const nav = async (label, expectPath, sel = null) => {
    try {
      await page.evaluate((lbl) => {
        const rails = [...document.querySelectorAll('aside')]
        for (const rail of rails) {
          const a = [...rail.querySelectorAll('a')].find((x) => x.textContent.trim().startsWith(lbl))
          if (a) { a.click(); return }
        }
        throw new Error('link not found: ' + lbl)
      }, label)
      await new Promise((r) => setTimeout(r, 1600))
      const path = await page.evaluate(() => location.pathname + location.search)
      return path
    } catch (e) { return 'ERR ' + String(e).slice(0, 100) }
  }

  // Community deep link
  await page.goto(BASE + '/discover', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
  await new Promise((r) => setTimeout(r, 2800))
  await waitRail('Suggested communities')
  const commPath = await page.evaluate(() => {
    const rail = [...document.querySelectorAll('aside')].find((a) => a.textContent.includes('Suggested communities'))
    const a = [...rail.querySelectorAll('a')].find((x) => x.getAttribute('href')?.startsWith('/hubs?city='))
    a.click()
    return null
  }).then(() => new Promise((r) => setTimeout(r, 1600)).then(() => page.evaluate(() => location.pathname + location.search)))
  ok('Community link -> /hubs?city=', commPath.startsWith('/hubs?city='), commPath)

  // Activity detail link
  await page.goto(BASE + '/discover', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
  await new Promise((r) => setTimeout(r, 2800))
  await waitRailSelector('a[href^="/experiences/browse/"]')
  const actPath = await page.evaluate(() => {
    const rail = [...document.querySelectorAll('aside')].find((a) => a.textContent.includes('Rewards summary'))
    const a = [...rail.querySelectorAll('a')].find((x) => x.getAttribute('href')?.startsWith('/experiences/browse/'))
    a.click()
    return null
  }).then(() => new Promise((r) => setTimeout(r, 1600)).then(() => page.evaluate(() => location.pathname)))
  ok('Activity link -> /experiences/browse/:id', /^\/experiences\/browse\/\d+/.test(actPath), actPath)

  // Quick action -> create a story
  await page.goto(BASE + '/discover', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
  await new Promise((r) => setTimeout(r, 2800))
  await waitRail('Create a story')
  const qaPath = await nav('Create a story')
  ok('Quick action -> /moments', qaPath === '/moments', qaPath)

  // Rewards link
  await page.goto(BASE + '/discover', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
  await new Promise((r) => setTimeout(r, 2800))
  await waitRail('View rewards')
  const rwPath = await nav('View rewards')
  ok('Rewards link -> /rewards', rwPath === '/rewards', rwPath)

  // Responsive checks
  for (const w of [1600, 1440, 1280, 1180, 1100, 1024]) {
    await page.setViewport({ width: w, height: 1000, deviceScaleFactor: 1 })
    await page.goto(BASE + '/discover', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
    await page.waitForFunction(() => [...document.querySelectorAll('aside')].some((a) => a.textContent.includes('Rewards summary')), { timeout: 15000 }).catch(() => {})
    await new Promise((r) => setTimeout(r, 600))
    const m = await page.evaluate(() => {
      const doc = document.documentElement
      const rail = [...document.querySelectorAll('aside')].find((a) => a.textContent.includes('Rewards summary'))
      return { sw: doc.scrollWidth, cw: doc.clientWidth, railVisible: !!rail && getComputedStyle(rail).display !== 'none' }
    })
    ok(`NO overflow @${w}`, m.sw <= m.cw + 1, `${m.sw} <= ${m.cw}`)
    ok(`Rail visible @${w}`, m.railVisible)
  }

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await page.goto(BASE + '/discover', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!document.querySelector('#discover-results'), { timeout: 20000 })
  await new Promise((r) => setTimeout(r, 900))
  const mob = await page.evaluate(() => {
    const doc = document.documentElement
    const rail = [...document.querySelectorAll('aside')].find((a) => a.textContent.includes('Rewards summary'))
    return { sw: doc.scrollWidth, cw: doc.clientWidth, railVisible: !!rail && getComputedStyle(rail).display !== 'none' }
  })
  ok('NO overflow @390', mob.sw <= mob.cw + 1, `${mob.sw} <= ${mob.cw}`)
  ok('Rail hidden @390', !mob.railVisible)

  ok('No console/page errors', errors.length === 0, [...new Set(errors)].join(' | '))
} catch (e) {
  ok('PROBE runtime error', false, String(e).slice(0, 400))
}

await browser.close()
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}${r.extra ? `  -> ${r.extra}` : ''}`)
const fails = results.filter((r) => !r.pass).length
console.log(`\n${results.length - fails}/${results.length} checks passed`)
process.exit(fails ? 1 : 0)
