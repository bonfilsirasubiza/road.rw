// End-to-end login flow probe against a running dev stack.
// Usage (from frontend/): node tools/auth-flow.mjs  (uses http://localhost:5173)
import puppeteer from 'puppeteer-core'

const BASE = process.env.AUDIT_BASE || 'http://localhost:5173'
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})

async function newPage() {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  return page
}

async function goto(page, url) {
  for (let i = 0; i < 4; i++) {
    try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }); return } catch (e) { console.log('  retry', i, e.message.slice(0, 60)) }
  }
  throw new Error('nav failed: ' + url)
}

async function doLogin(page, identifier, password) {
  await page.waitForSelector('input[name="identifier"]', { timeout: 20000 })
  await page.type('input[name="identifier"]', identifier)
  await page.type('input[name="password"]', password)
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {}),
    page.click('button[type="submit"]'),
  ])
  await new Promise((r) => setTimeout(r, 2500))
  return await page.evaluate(() => ({
    url: location.pathname,
    hasToken: !!localStorage.getItem('roadnet_token'),
    tokenLen: (localStorage.getItem('roadnet_token') || '').length,
    user: JSON.parse(localStorage.getItem('roadnet_user') || '{}').displayName || null,
  }))
}

const results = []

// ---- Case 1: success via the real form (demo individual, profile completed) ----
{
  const page = await newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 120)))
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)) })
  await goto(page, BASE + '/login')
  const auth = await doLogin(page, 'ravi.sharma@example.com', 'SeedPass123!')
  const meOk = await page.evaluate(async () => {
    const r = await fetch('/api/me', { headers: { Authorization: 'Bearer ' + localStorage.getItem('roadnet_token') } })
    return { status: r.status, email: (await r.json().catch(() => ({}))).email }
  })
  results.push({ case: '1 success login (ravi.sharma)', auth, meOk, errs })
  await page.close()
}

// ---- Case 2: wrong password shows inline error, stays on /login ----
{
  const page = await newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 120)))
  await goto(page, BASE + '/login')
  await page.waitForSelector('input[name="identifier"]', { timeout: 20000 })
  await page.type('input[name="identifier"]', 'ravi.sharma@example.com')
  await page.type('input[name="password"]', 'definitely-wrong')
  await page.click('button[type="submit"]')
  await new Promise((r) => setTimeout(r, 2500))
  const state = await page.evaluate(() => ({
    url: location.pathname,
    toast: Array.from(document.querySelectorAll('[role="status"], [aria-live], .toast')).map((n) => n.textContent.trim()).join(' | ').slice(0, 160),
    hasToken: !!localStorage.getItem('roadnet_token'),
  }))
  results.push({ case: '2 wrong password rejected', state, errs })
  await page.close()
}

// ---- Case 3: admin login redirects to /admin/dashboard ----
{
  const page = await newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 120)))
  await goto(page, BASE + '/login')
  const auth = await doLogin(page, 'admin@gmail.com', 'Admin@12345')
  results.push({ case: '3 admin login redirect', auth, errs })
  await page.close()
}

console.log(JSON.stringify(results, null, 2))
await browser.close()