import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-count',
  args: ['--no-sandbox', '--disable-gpu'],
  protocolTimeout: 180000,
})

for (const route of ['/about', '/community']) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await new Promise((r) => setTimeout(r, 3000))
  await page.evaluate(async () => {
    const h = document.body.scrollHeight
    for (let y = 0; y < h; y += 120) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 80))
    }
  })
  await new Promise((r) => setTimeout(r, 2500))
  const out = await page.evaluate(() => {
    const nums = [...document.querySelectorAll('body')].map(() => '')
    const big = [...document.querySelectorAll('p.text-3xl,p.text-4xl')]
    return {
      big: big.slice(0, 8).map((p) => p.textContent.trim()).filter(Boolean),
      stranded: [...document.querySelectorAll('[data-animate],[data-animate-stagger]')].filter(
        (el) => {
          const cs = getComputedStyle(el)
          return cs.opacity === '0'
        },
      ).length,
    }
  })
  console.log(`== ${route} stranded=${out.stranded} numbers=${JSON.stringify(out.big)} errors=${errors.length}`)
  if (errors.length) console.log('   ' + strings(errors))
  await page.close()
}
await browser.close()

function strings(a) {
  return a.map((s) => s.slice(0, 120)).join(' | ')
}