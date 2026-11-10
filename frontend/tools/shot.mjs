// Screenshot + console/page-error capture for a route.
// Usage: node tools/shot.mjs / /tmp/shot.png [width] [height]
import puppeteer from 'puppeteer-core'

const BASE = process.env.AUDIT_BASE || 'http://localhost:5173'
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const route = process.argv[2] || '/'
const out = process.argv[3] || 'shot.png'
const width = Number(process.argv[4] || 1440)
const height = Number(process.argv[5] || 900)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width, height })

const errors = []
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`)
})
page.on('requestfailed', (r) => {
  const u = r.url()
  if (!u.startsWith('data:')) errors.push(`requestfailed: ${u.slice(0, 160)} (${r.failure()?.errorText})`)
})

await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 })
await new Promise((r) => setTimeout(r, 2500))
await page.screenshot({ path: out, fullPage: true })

// Footer gap: distance from the last visible content block to the footer top,
// and whether the footer bottom aligns with the page bottom.
const layout = await page.evaluate(() => {
  const footer = document.querySelector('footer')
  const doc = document.documentElement
  const gap = footer ? Math.round(footer.getBoundingClientRect().top + window.scrollY - (doc.scrollHeight - footer.getBoundingClientRect().height)) : null
  return {
    scrollHeight: doc.scrollHeight,
    footerTop: footer ? Math.round(footer.getBoundingClientRect().top + window.scrollY) : null,
    footerHeight: footer ? Math.round(footer.getBoundingClientRect().height) : null,
    contentFooterGap: gap,
  }
})

console.log(JSON.stringify({ route, out, errors, layout }, null, 2))
await browser.close()
