import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'] })
async function goto(page, url) {
  for (let i = 0; i < 4; i++) { try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }); return } catch {} }
  throw new Error('nav failed')
}
for (const w of [390, 1440]) {
  for (const c of ['/', '/about', '/login']) {
    const page = await browser.newPage()
    await page.setViewport({ width: w, height: 900 })
    await goto(page, 'http://localhost:5173' + c)
    await new Promise((r) => setTimeout(r, 2200))
    const info = await page.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      ctaVisible: !!Array.from(document.querySelectorAll('a,button')).find((e) => e.textContent.trim().slice(0,30).includes('Create a free account')),
    }))
    console.log(`${w}px`, c, JSON.stringify(info))
    await page.close()
  }
}
await browser.close()
