import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
const errs = []
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)))
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)) })
for (let i = 0; i < 4; i++) { try { await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded', timeout: 30000 }); break } catch (e) { console.log('retry nav', i) } }
await page.waitForSelector('input[name="identifier"]', { timeout: 20000 })
await page.type('input[name="identifier"]', 'ravi.sharma@example.com')
await page.type('input[name="password"]', 'SeedPass123!')
await Promise.all([
  page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {}),
  page.click('button[type="submit"]'),
])
await new Promise((r) => setTimeout(r, 3000))
console.log('url after login:', await page.evaluate(() => location.pathname))
await page.goto('http://localhost:5173/discover', { waitUntil: 'networkidle2', timeout: 60000 })
await new Promise((r) => setTimeout(r, 2500))
await page.screenshot({ path: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\discover-baseline-full.png', fullPage: true })
const info = await page.evaluate(() => {
  const cards = Array.from(document.querySelectorAll('article')).length
  const imgs = Array.from(document.images).map((i) => (i.currentSrc || i.src).slice(0, 90))
  const h = document.querySelectorAll('h1, h2').length
  return {
    url: location.pathname,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
    cards,
    headings: Array.from(document.querySelectorAll('h1, h2')).map((x) => x.textContent.trim().replace(/\s+/g, ' ')).slice(0, 12),
    heroImg: imgs.slice(0, 3),
    brokenImgs: Array.from(document.images).filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.getAttribute('src')).slice(0, 6),
  }
})
console.log(JSON.stringify(info, null, 2))
console.log('ERRORS', JSON.stringify(errs, null, 0).slice(0, 800))
await browser.close()