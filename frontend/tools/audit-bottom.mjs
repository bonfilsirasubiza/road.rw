import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-bottom',
  args: ['--no-sandbox', '--disable-gpu'],
  protocolTimeout: 180000,
})

const route = process.argv[2] || '/'
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
await new Promise((r) => setTimeout(r, 4000))

// Same aggressive scroll as audit-verify.
await page.evaluate(async () => {
  const h = document.body.scrollHeight
  for (let y = 0; y < h; y += 500) {
    window.scrollTo(0, y)
    await new Promise((r) => setTimeout(r, 60))
  }
})
await new Promise((r) => setTimeout(r, 2500))

// Stop; classify every opacity-0 element by position vs the 92% release line.
const report1 = await page.evaluate(() => {
  const y = window.scrollY
  const vh = window.innerHeight
  const relLine = vh * 0.92
  const hidden = []
  document.querySelectorAll('[data-animate],[data-animate-stagger]').forEach((el) => {
    if (getComputedStyle(el).opacity !== '0') return
    const r = el.getBoundingClientRect()
    hidden.push({
      cls: (el.className || el.tagName).slice(0, 48),
      top: Math.round(r.top),
      bottom: Math.round(r.bottom),
      belowRelLine: r.top >= relLine,
      offViewport: r.top >= vh || r.bottom <= 0,
    })
  })
  return { scrollY: y, vh, hidden }
})

// One small nudge to the absolute bottom releases the bottom band.
await page.evaluate(async () => {
  window.scrollTo(0, document.body.scrollHeight)
  await new Promise((r) => setTimeout(r, 300))
})
const still = await page.evaluate(() =>
  document.querySelectorAll('[data-animate],[data-animate-stagger]').length ? [...document.querySelectorAll('[data-animate],[data-animate-stagger]')].filter((el) => getComputedStyle(el).opacity === '0').map((el) => (el.className || '').slice(0, 48)) : [],
)

console.log('==', route, 'scrollY', report1.scrollY, 'relLine', report1.relLine)
report1.hidden.forEach((h) => console.log(`   hidden top=${h.top} bottom=${h.bottom} belowRelLine=${h.belowRelLine} offViewport=${h.offViewport}  ${h.cls}`))
console.log('   stillHiddenAfterNudge:', still.length ? still : 'none')

await browser.close()