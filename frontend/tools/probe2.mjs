import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'] })
async function goto(page, url) {
  for (let i = 0; i < 4; i++) {
    try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }); return } catch (e) { console.log('retry', i, e.message.slice(0,60)) }
  }
  throw new Error('nav failed')
}
for (const route of ['/', '/about', '/login']) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await goto(page, 'http://localhost:5173' + route)
  await new Promise((r) => setTimeout(r, 2500))
  const info = await page.evaluate(() => ({
    bg: !!document.querySelector('.rnet-bg'),
    marketing: !!document.querySelector('.rnet-marketing'),
    landing: !!document.querySelector('.rnet-landing'),
    motionReady: document.documentElement.classList.contains('rnet-motion-ready'),
    canvases: document.querySelectorAll('canvas').length,
    bodyBg: getComputedStyle(document.body).backgroundColor,
  }))
  console.log(route, JSON.stringify(info))
  await page.close()
}
await browser.close()
