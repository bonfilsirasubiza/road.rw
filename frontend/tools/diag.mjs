import puppeteer from 'puppeteer-core'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const BASE = 'http://localhost:5173'
const route = process.argv[2] || '/'
const out = process.argv[3] || 'diag.json'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })

const errors = []
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 300)}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 200)}`)
})

await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 })
await new Promise((r) => setTimeout(r, 3000))

const report = await page.evaluate(() => {
  const res = {}
  const doc = document.documentElement
  res.scroll = { w: doc.scrollWidth, h: doc.scrollHeight, clientW: doc.clientWidth }
  res.horizontalOverflow = doc.scrollWidth - doc.clientWidth

  const vis = (el) => {
    const s = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05 && r.width > 0 && r.height > 0
  }

  // headings outline
  res.headings = [...document.querySelectorAll('h1,h2,h3')]
    .filter(vis)
    .map((el) => `${el.tagName}: ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 90)}`)

  // invisible but present (animation stuck)
  res.invisible = [...document.querySelectorAll('[data-animate], [class*="rnet-anim"]')]
    .filter((el) => vis(el) === false && el.getBoundingClientRect().width > 0)
    .slice(0, 20)
    .map((el) => {
      const s = getComputedStyle(el)
      return `${el.tagName}.${(el.className || '').toString().slice(0, 60)} op=${s.opacity} tr=${s.transform.slice(0, 40)}`
    })

  // offscreen / overflowing elements
  res.overflowing = [...document.querySelectorAll('body *')]
    .filter((el) => {
      if (!vis(el)) return false
      const r = el.getBoundingClientRect()
      return r.right > doc.clientWidth + 4 || r.left < -4
    })
    .slice(0, 15)
    .map((el) => {
      const r = el.getBoundingClientRect()
      return `${el.tagName}.${(el.className || '').toString().slice(0, 50)} left=${Math.round(r.left)} right=${Math.round(r.right)}`
    })

  // zero-height sections that should have content
  res.sections = [...document.querySelectorAll('section')].slice(0, 30).map((s) => {
    const r = s.getBoundingClientRect()
    const h = s.querySelector('h1,h2,h3')
    return `${Math.round(r.height)}px :: ${(h ? h.textContent.trim().replace(/\s+/g, ' ') : s.textContent.trim().replace(/\s+/g, ' ').slice(0, 60)).slice(0, 70)}`
  })

  // broken images
  res.brokenImages = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src)
  res.images = [...document.images].map((i) => `${i.currentSrc || i.src} ${i.naturalWidth}x${i.naturalHeight}`)

  // nav/footer link targets
  res.links = [...document.querySelectorAll('a')].filter(vis).slice(0, 60).map((a) => `${a.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)} -> ${a.getAttribute('href')}`)

  res.title = document.title
  res.bodyBg = getComputedStyle(document.body).backgroundColor
  return res
})

console.log(JSON.stringify({ route, errors: [...new Set(errors)].slice(0, 25), report }, null, 2))
await browser.close()

