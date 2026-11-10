// Debug helper: list undersized interactive elements on a route.
// Usage: node tools/peek-touch.mjs /login 360
import puppeteer from 'puppeteer-core'

const BASE = process.env.AUDIT_BASE || 'http://localhost:5173'
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const route = process.argv[2] || '/'
const width = Number(process.argv[3] || 360)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
await page.setViewport({ width, height: 800 })
await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 30000 })
await new Promise((r) => setTimeout(r, 1500))

const rows = await page.evaluate(() => {
  const out = []
  document.querySelectorAll('a, button, input, select, textarea, [role="button"], summary').forEach((el) => {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return
    if (r.height >= 32 && r.width >= 32) return
    const cls = (el.className && typeof el.className === 'string' ? el.className : '').slice(0, 90)
    const text = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().slice(0, 40)
    const path = (() => {
      const parts = []
      let n = el
      while (n && n.nodeType === 1 && parts.length < 4) {
        let s = n.tagName.toLowerCase()
        if (n.id) s += '#' + n.id
        parts.unshift(s)
        n = n.parentElement
      }
      return parts.join('>')
    })()
    out.push({ tag: el.tagName.toLowerCase(), w: Math.round(r.width), h: Math.round(r.height), text, cls, path })
  })
  return out
})

console.log(`${route} @ ${width}px — undersized targets: ${rows.length}`)
rows.forEach((r) => console.log(`  ${r.tag} ${r.w}x${r.h}  "${r.text}"\n     ${r.path}\n     ${r.cls}`))

await browser.close()
