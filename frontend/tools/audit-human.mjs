import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const routes = process.argv.slice(2)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-human2',
  args: ['--no-sandbox', '--disable-gpu'],
  protocolTimeout: 180000,
})

for (const route of routes) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)))
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await new Promise((r) => setTimeout(r, 4000))

  const legible = await page.evaluate(() => {
    const h1 = document.querySelector('section h1, .rnet-page-backdrop + div h1')
    if (!h1) return { h1: null }
    const r = h1.getBoundingClientRect()
    const stars = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2))
    return {
      h1: h1.textContent.slice(0, 50),
      opacity: getComputedStyle(h1).opacity,
      color: getComputedStyle(h1).color,
      onTop: stars === h1 || h1.contains(stars) || stars?.closest?.('h1') === h1,
      withinViewport: r.top >= 0 && r.bottom <= 900,
    }
  })

  // Human-like scroll all the way down.
  await page.evaluate(async () => {
    const h = document.body.scrollHeight
    for (let y = 0; y < h; y += 120) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 90))
    }
  })
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight)
    await new Promise((r) => setTimeout(r, 400))
  })

  const stranded = await page.evaluate(() => {
    const all = [...document.querySelectorAll('[data-animate],[data-animate-stagger]')]
    return {
      total: all.length,
      stranded: all.filter((el) => getComputedStyle(el).opacity === '0').length,
    }
  })

  console.log(`== ${route} legible=${JSON.stringify(legible)} stranded=${JSON.stringify(stranded)} errors=${errors.length}`)
  await page.close()
}
await browser.close()