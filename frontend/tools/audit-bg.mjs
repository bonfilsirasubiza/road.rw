import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-browse',
  args: ['--no-sandbox', '--disable-gpu'],
  protocolTimeout: 180000,
})

for (const route of ['/', '/experiences/browse', '/about']) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 140)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 120)}`) })
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await new Promise((r) => setTimeout(r, 2500))

  const out = await page.evaluate(() => {
    const bg = document.querySelector('.rnet-bg') || document.body
    const backdrop = document.querySelector('.rnet-page-backdrop')
    const sect = document.querySelector('section[aria-label*="slideshow"]') || (() => {
      // browse hero is not a carousel section; find backdrop's section
      const el = document.querySelector('.rnet-page-backdrop')
      return el?.closest('section')
    })()
    const hero = sect || document.querySelector('section')
    const r = hero ? hero.getBoundingClientRect() : null
    return {
      whiteBg: getComputedStyle(bg).backgroundColor === 'rgb(255, 255, 255)',
      heartsDom: document.querySelectorAll('canvas, .rnet-bg__aurora').length,
      backdropPresent: !!backdrop,
      backdropImgs: backdrop ? backdrop.querySelectorAll('img').length : 0,
      heroH: r ? Math.round(r.height) : null,
      heroVh: r ? (r.height / window.innerHeight).toFixed(2) : null,
      backdropInHero: backdrop && r ? Math.abs(backdrop.getBoundingClientRect().height - r.height) <= 2 : false,
      purpose: /Our purpose/i.test(document.body.textContent),
      heroStats: (hero ? hero.textContent : '').match(/Members|Countries|Cities/) ? true : false,
      searchInput: !!document.querySelector('input[placeholder^="Search"]'),
      dots: document.querySelectorAll('button[aria-label^="Go to slide"]').length,
    }
  })
  console.log(`== ${route} ${JSON.stringify(out)} errors=${errors.length}`)
  await page.close()
}
await browser.close()