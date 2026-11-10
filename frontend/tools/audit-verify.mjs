import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const routes = process.argv.slice(2)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-verify',
  args: ['--no-sandbox', '--disable-gpu'],
  protocolTimeout: 180000,
})

for (const route of routes) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('requestfailed', (r) => errors.push(`reqfail: ${r.url()} ${r.failure()?.errorText}`))
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`) })

  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await new Promise((r) => setTimeout(r, 4000))

  const first = await page.evaluate(() => {
    const bd = document.querySelector('.rnet-page-backdrop')
    const cs = bd ? getComputedStyle(bd) : null
    return {
      backdrop: bd
        ? { position: cs.position, z: cs.zIndex, opacity: cs.opacity, w: bd.offsetWidth, h: bd.offsetHeight }
        : null,
      bgImgs: bd ? [...bd.querySelectorAll('img')].map((i) => ({ ok: i.naturalWidth > 0, op: getComputedStyle(i).opacity })) : [],
      navPos: getComputedStyle(document.querySelector('header, nav') || document.body).position,
      headerCls: (document.querySelector('header')?.className || '').slice(0, 60),
      heroOpacity: (() => { const h = document.querySelector('section[aria-roledescription="carousel"]'); return h ? getComputedStyle(h).opacity : null })(),
      sectionPad: [...document.querySelectorAll('.rnet-section')].slice(0, 4).map((s) => getComputedStyle(s).paddingTop),
      anim: document.querySelectorAll('[data-animate],[data-animate-stagger]').length,
      staggers: document.querySelectorAll('[data-animate-stagger]').length,
    }
  })

  // Below-fold elements that are still hidden right now (never scrolled).
  const hiddenBefore = await page.evaluate(() => {
    let n = 0
    document.querySelectorAll('[data-animate],[data-animate-stagger]').forEach((el) => {
      if (getComputedStyle(el).opacity === '0') n += 1
    })
    return n
  })

  // Scroll the whole page, then look for anything stranded at opacity 0.
  await page.evaluate(async () => {
    const h = document.body.scrollHeight
    for (let y = 0; y < h; y += 500) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 60))
    }
  })
  await new Promise((r) => setTimeout(r, 2500))

  const after = await page.evaluate(() => {
    const stranded = []
    document.querySelectorAll('[data-animate],[data-animate-stagger]').forEach((el) => {
      if (getComputedStyle(el).opacity === '0') stranded.push((el.className || el.tagName).slice(0, 60))
    })
    const kids = []
    document.querySelectorAll('[data-animate-stagger]').forEach((el) => {
      ;[...el.children].forEach((k) => {
        if (getComputedStyle(k).opacity === '0') kids.push((k.className || k.tagName).slice(0, 50))
      })
    })
    // Layering: what does the browser paint in the middle of the document?
    const mid = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
    const atFooter = (() => {
      const f = document.querySelector('footer')
      if (!f) return null
      const r = f.getBoundingClientRect()
      if (r.top < 0 || r.top > window.innerHeight) return null
      return document.elementFromPoint(window.innerWidth / 2, Math.min(window.innerHeight - 5, r.top + 40))?.tagName
    })()
    return {
      stranded,
      strandedKids: kids,
      midTag: mid ? `${mid.tagName}.${String(mid.className).split(' ')[0]}` : null,
      atFooter,
      footerVisible: (() => { const f = document.querySelector('footer'); if (!f) return null; const r = f.getBoundingClientRect(); return Math.round(r.top) })(),
      docH: document.body.scrollHeight,
    }
  })

  console.log('==', route, JSON.stringify({ ...first, hiddenBefore, ...after }, null, 0))
  console.log('   errors:', errors.length ? errors.slice(0, 8) : 'none')
  await page.close()
}

await browser.close()
