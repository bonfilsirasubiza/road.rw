import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-shot2',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
  protocolTimeout: 180000,
})

for (const [route, name] of [['/', 'v3-home'], ['/experiences/browse', 'v3-browse']]) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await new Promise((r) => setTimeout(r, 4500))
  await page.screenshot({ path: `${OUT}\\${name}.png` })
  console.log(`saved ${name}.png`)

  // Strip just below the hero to show the white body + hero break.
  await page.evaluate(async () => {
    const hero = document.querySelector('section[aria-label*="slideshow"]')?.getBoundingClientRect?.().height
    window.scrollTo(0, Math.max(0, Math.round(hero * 0.9)))
    await new Promise((r) => setTimeout(r, 500))
  })
  await page.screenshot({ path: `${OUT}\\${name}-scroll.png` })
  console.log(`saved ${name}-scroll.png`)
  await page.close()
}
await browser.close()