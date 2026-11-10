import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'] })
async function goto(page, url) {
  for (let i = 0; i < 4; i++) {
    try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }); return } catch (e) { console.log('retry', i, e.message.slice(0,60)) }
  }
  throw new Error('nav failed')
}
const consoleErrors = []
for (const c of ['/', '/about', '/login']) {
  const page = await browser.newPage()
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(c + ' :: ' + m.text().slice(0, 140)) })
  page.on('pageerror', (e) => consoleErrors.push(c + ' :: PAGEERROR ' + String(e).slice(0, 140)))
  await page.setViewport({ width: 1440, height: 900 })
  await goto(page, 'http://localhost:5173' + c)
  await new Promise((r) => setTimeout(r, 3000))
  const info = await page.evaluate(() => {
    const h1s = Array.from(document.querySelectorAll('h1, h2')).map((h) => h.textContent.trim().replace(/\s+/g, ' ')).slice(0, 8)
    const picsum = Array.from(document.images).filter((i) => (i.currentSrc || i.src).includes('picsum')).length
    const broken = Array.from(document.images).filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.getAttribute('src')).slice(0, 8)
    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth
    const anims = (document.querySelector('main, .rnet-landing, .relative') && document.querySelectorAll('.rd-anim-slide-up, .rnet-motion-ready').length) || 0
    return {
      h1s,
      picsum,
      broken,
      overflow,
      loginInputs: Array.from(document.querySelectorAll('input')).map((i) => i.name).filter(Boolean),
      hasWelcome: document.body.textContent.includes('Welcome back'),
      rdAnimClass: !!document.querySelector('.rd-anim-slide-up'),
      bodyOverflowY: getComputedStyle(document.body).overflowY,
    }
  })
  console.log(c, JSON.stringify(info))
  await page.close()
}
console.log('CONSOLE_ERRORS', JSON.stringify(consoleErrors, null, 0))
await browser.close()