import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})

async function login(page, id, pw) {
  await page.waitForSelector('input[name="identifier"]', { timeout: 20000 })
  await page.type('input[name="identifier"]', id, { delay: 5 })
  await page.type('input[name="password"]', pw, { delay: 5 })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 40000 }).catch(() => {}),
    page.click('button[type="submit"]'),
  ])
  await new Promise((r) => setTimeout(r, 3000))
}

const results = []

// 1) Individual with a stale "/" intent persisted (the reported bug): must land on /discover.
{
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 40000 })
  await page.evaluate(() => sessionStorage.setItem('roadnet_intended_destination', '/'))
  await login(page, 'ravi.sharma@example.com', 'SeedPass123!')
  results.push(await page.evaluate(() => ({ case: 'individual + stale "/" intent', url: location.pathname })))
  await page.close()
}

// 2) Regular fresh individual login
{
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 40000 })
  await login(page, 'ravi.sharma@example.com', 'SeedPass123!')
  results.push(await page.evaluate(() => ({ case: 'individual fresh login', url: location.pathname })))
  await page.close()
}

// 3) Admin unaffected
{
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 40000 })
  await login(page, 'admin@gmail.com', 'Admin@12345')
  results.push(await page.evaluate(() => ({ case: 'admin login', url: location.pathname })))
  await page.close()
}

console.log(JSON.stringify(results, null, 2))
await browser.close()