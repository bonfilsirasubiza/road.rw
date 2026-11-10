import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const route = process.argv[2] || '/about'
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto('http://localhost:5173' + route, { waitUntil: 'domcontentloaded', timeout: 60000 })
await new Promise((r) => setTimeout(r, 4000))
const out = await page.evaluate(() => {
  const res = []
  document.querySelectorAll('*').forEach((el) => {
    const s = getComputedStyle(el)
    if (el.className && typeof el.className === 'string' && /is-in|rnet-anim/.test(el.className)) {
      if (parseFloat(s.opacity) < 0.9) {
        res.push({
          tag: el.tagName,
          cls: el.className,
          opacity: s.opacity,
          translate: s.translate,
          transform: s.transform,
          display: s.display,
          dataAttrs: [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `${a.name}=${a.value}`),
          parentCls: (el.parentElement?.className || '').toString().slice(0, 80),
          text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80),
          rect: JSON.stringify(el.getBoundingClientRect()),
        })
      }
    }
  })
  return res
})
console.log(JSON.stringify(out, null, 2))
await browser.close()
