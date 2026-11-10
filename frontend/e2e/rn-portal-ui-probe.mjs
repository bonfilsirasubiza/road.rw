import puppeteer from 'puppeteer-core'

const BASE = process.env.BASE || 'http://localhost:4173'
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'

const user = {
  id: 1,
  email: 'qa@example.com',
  displayName: 'QA Tester',
  username: 'qatester',
  role: 'USER',
  profileCompleted: true,
  subscriptionTier: 'FREE',
}

/** Backend stand-in: enough shape for each page to render its happy path. */
function mockFor(url) {
  const path = url.replace(/^.*\/api/, '')
  if (path === '/me') return user
  if (path.startsWith('/marketplace/categories'))
    return [{ key: 'RESTAURANT', label: 'Restaurant' }, { key: 'HOTEL', label: 'Hotel' }]
  if (path.startsWith('/marketplace/mine')) return []
  if (path.startsWith('/marketplace'))
    return [{
      id: 1, title: 'Lakeview Dinner', partner: 'Savored', city: 'Kigali',
      address: 'KN 3 Ave', category: 'RESTAURANT', priceRwf: 12000,
      capacity: 10, redeemedCount: 2, description: 'A quiet dinner with a view.',
    }]
  if (path.startsWith('/rewards')) {
    return {
      pointsBalance: 140, walletBalance: 25000, referredById: null,
      roadStatus: { level: 'EXPLORER', label: 'Explorer', nextLevel: true, nextLabel: 'Connector', toNext: 60, description: 'You are climbing.' },
      badges: [{ type: 'GENTLEMAN', level: 3 }], premiumDiscoveryActive: false,
    }
  }
  if (path.startsWith('/languages')) return [{ id: 1, name: 'English' }]
  if (path.includes('/unread-count') || path.includes('/latest-unread')) return { count: 0 }
  if (path.startsWith('/discover')) return { candidates: [], totalElements: 0 }
  if (path.startsWith('/subscription')) return { plan: 'FREE' }
  if (path.startsWith('/chat/summary')) return []
  return Array.isArray(url) ? [] : {}
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

const report = []

async function probe(path) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`)
  })

  await page.setRequestInterception(true)
  page.on('request', (req) => {
    const url = req.url()
    if (url.includes('/api/')) {
      const body = mockFor(url)
      req.respond({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify(body),
      })
      return
    }
    req.continue()
  })

  await page.evaluateOnNewDocument((u) => {
    localStorage.setItem('roadnet_token', 'qa-test-token')
    localStorage.setItem('roadnet_user', JSON.stringify(u))
  }, user)

  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 30000 }).catch((e) => errors.push(`nav: ${e.message}`))
  await new Promise((r) => setTimeout(r, 2500))

  const out = { path, errors }
  out.url = await page.evaluate(() => location.pathname)
  out.header = await page.evaluate(() => document.querySelector('h1')?.textContent?.trim() || null)
  out.dialogs = await page.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 200)))
  out.fixedOverlays = await page.evaluate(() =>
    [...document.querySelectorAll('div')]
      .filter((d) => {
        const s = getComputedStyle(d)
        const r = d.getBoundingClientRect()
        return s.position === 'fixed' && s.display !== 'none' && s.visibility !== 'hidden' &&
          r.width > 200 && r.height > 150 && parseFloat(s.zIndex || 0) >= 50
      })
      .map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 200)))
  out.sidebar = await page.evaluate(() =>
    [...document.querySelectorAll('nav a')].map((a) => a.textContent.trim()).filter(Boolean).slice(0, 12))

  const shot = `/tmp/rn-qa${path.replace(/\W+/g, '_') || '_root'}.png`
  await page.screenshot({ path: shot }).catch(() => {})
  out.screenshot = shot
  report.push(out)
  await page.close()
}

for (const p of ['/marketplace', '/experiences', '/rewards', '/discover']) {
  await probe(p)
}

await browser.close()
console.log(JSON.stringify(report, null, 2))
