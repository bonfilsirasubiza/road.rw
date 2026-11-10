import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const accounts = [
  { role: 'member', id: 'ravi.sharma@example.com', pw: 'SeedPass123!', expect: '/discover' },
  { role: 'admin', id: 'admin@gmail.com', pw: 'Admin@12345', expect: '/admin/dashboard' },
  { role: 'provider', id: 'tomasz.nowak@example.com', pw: 'Password123!', expect: '/provider/dashboard' },
  { role: 'org', id: 'idrissa.kone@example.com', pw: 'Password123!', expect: '/organization/dashboard' },
]

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})

async function login(page, id, pw) {
  await page.type('input[name="identifier"]', id, { delay: 5 })
  await page.type('input[name="password"]', pw, { delay: 5 })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 40000 }).catch(() => {}),
    page.click('button[type="submit"]'),
  ])
  await new Promise((r) => setTimeout(r, 3000))
}

const results = []

for (const acct of accounts) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  const errs = []
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 140)))
  try {
    await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 40000 })
    await page.waitForSelector('input[name="identifier"]', { timeout: 20000 })
    await login(page, acct.id, acct.pw)
    const state = await page.evaluate(() => ({
      url: location.pathname,
      loading: [...document.querySelectorAll('p,div')].some((n) => n.children.length === 0 && /^Loading\.\.\.?$/.test(n.textContent.trim())),
      h1: document.querySelector('h1')?.textContent?.trim() || null,
    }))
    results.push({ role: acct.role, url: state.url, ok: state.url === acct.expect, loadingShown: state.loading, h1: state.h1, errs: [...new Set(errs)] })
  } catch (e) {
    results.push({ role: acct.role, error: e.message.slice(0, 160), errs: [...new Set(errs)] })
  }
  await page.close()
}

// ---- Reproduction: /api/me never settles -> ready pinned false, then login ----
{
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  const errs = []
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 140)))
  await page.setRequestInterception(true)
  let meHeld = 0
  page.on('request', (req) => {
    if (req.url().includes('/api/me')) { meHeld++; return /* never fulfill -> hangs */ }
    req.continue()
  })
  try {
    await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 40000 })
    await page.waitForSelector('input[name="identifier"]', { timeout: 20000 })
    await new Promise((r) => setTimeout(r, 1500))
    const before = await page.evaluate(() => {
      const t = [...document.querySelectorAll('p,div')].filter((n) => n.children.length === 0 && /^Loading\.\.\.?$/.test(n.textContent.trim()))
      return { loadingScreenBeforeLogin: t.length > 0 }
    })
    await login(page, 'admin@gmail.com', 'Admin@12345')
    const after = await page.evaluate(() => ({
      url: location.pathname,
      loading: [...document.querySelectorAll('p,div')].some((n) => n.children.length === 0 && /^Loading\.\.\.?$/.test(n.textContent.trim())),
      h1: document.querySelector('h1')?.textContent?.trim() || null,
    }))
    results.push({ repro: true, meCallsHeld: meHeld, before, after, ok: after.url === '/admin/dashboard' && !after.loading, errs: [...new Set(errs)] })
  } catch (e) {
    results.push({ repro: true, error: e.message.slice(0, 200), errs: [...new Set(errs)] })
  }
  await page.close()
}

console.log(JSON.stringify(results, null, 2))
await browser.close()