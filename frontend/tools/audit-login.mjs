import puppeteer from 'puppeteer-core'

const BASE = process.env.AUDIT_BASE || 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const identifier = process.argv[2] || 'ravi.sharma@example.com'
const password = process.argv[3] || 'SeedPass123!'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-auth',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-first-run'],
  protocolTimeout: 120000,
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
const errors = []
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 240)}`)
})
page.on('response', (r) => {
  if (r.url().includes('/api/') && r.status() >= 400) errors.push(`http ${r.status()} ${r.url().replace(BASE, '')}`)
})

await page.goto(BASE + '/login', { waitUntil: 'networkidle2', timeout: 60000 })
await new Promise((r) => setTimeout(r, 1200))

const before = await page.evaluate(() => ({
  url: location.pathname + location.search,
  h1: document.querySelector('h1')?.textContent?.trim(),
  inputs: [...document.querySelectorAll('input')].map((i) => i.name || i.type),
  hasForm: !!document.querySelector('form'),
}))

await page.type('input[name="identifier"]', identifier, { delay: 10 })
await page.type('input[name="password"]', password, { delay: 10 })
await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => null),
  page.click('button[type="submit"]'),
])
await new Promise((r) => setTimeout(r, 3000))

const after = await page.evaluate(() => ({
  url: location.pathname + location.search,
  h1: document.querySelector('h1')?.textContent?.trim(),
  hasToken: !!localStorage.getItem('roadnet_token'),
  toast: document.querySelector('[role="status"], .toast, [class*="toast"]')?.textContent?.trim() || null,
  header: !!document.querySelector('header'),
}))

console.log(JSON.stringify({ before, after, errors: [...new Set(errors)] }, null, 2))
await browser.close()
