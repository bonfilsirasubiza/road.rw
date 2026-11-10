import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const route = process.argv[2] || '/'
const runs = Number(process.argv[3] || 3)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-diag',
  args: ['--no-sandbox', '--disable-gpu'],
  protocolTimeout: 180000,
})

for (let run = 1; run <= runs; run++) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await new Promise((r) => setTimeout(r, 4000))
  await page.evaluate(async () => {
    const h = document.body.scrollHeight
    for (let y = 0; y < h; y += 500) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 60))
    }
  })
  await new Promise((r) => setTimeout(r, 3000))

  const out = await page.evaluate(() => {
    const chain = (el) => {
      const res = []
      let n = el
      while (n && n !== document.body && res.length < 7) {
        const cs = getComputedStyle(n)
        res.push({
          t: n.tagName,
          c: String(n.className || '').slice(0, 46),
          stag: n.hasAttribute?.('data-animate-stagger') || false,
          rev: n.hasAttribute?.('data-animate') || false,
          anim: n.classList.contains('rnet-anim'),
          in: n.classList.contains('is-in'),
          op: cs.opacity,
          disp: cs.display,
          h: Math.round(n.getBoundingClientRect().height),
        })
        n = n.parentElement
      }
      return res
    }
    const stuck = []
    document.querySelectorAll('[data-animate],[data-animate-stagger]').forEach((el) => {
      if (getComputedStyle(el).opacity !== '0') return
      const r = el.getBoundingClientRect()
      stuck.push({
        cls: String(el.className || '').slice(0, 60),
        rect: { t: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width) },
        offsetParent: el.offsetParent ? String(el.offsetParent.className || el.offsetParent.tagName).slice(0, 30) : null,
        delay: el.style.getPropertyValue('--rnet-delay'),
        step: el.style.getPropertyValue('--rnet-stagger-step'),
        idx: el.style.getPropertyValue('--rnet-stagger-i'),
        chain: chain(el),
      })
    })
    return { ready: document.documentElement.classList.contains('rnet-motion-ready'), stuck }
  })
  console.log(`--- run ${run} ready=${out.ready} stuck=${out.stuck.length}`)
  out.stuck.forEach((s, i) => {
    console.log(`  [${i}] ${s.cls}`)
    console.log(`      rect=${JSON.stringify(s.rect)} offsetParent=${s.offsetParent} delay="${s.delay}" step="${s.step}" idx="${s.idx}"`)
    s.chain.forEach((c) => console.log(`      < ${c.t} stag=${c.stag} rev=${c.rev} anim=${c.anim} in=${c.in} op=${c.op} disp=${c.disp} h=${c.h} | ${c.c}`))
  })
  await page.close()
}
await browser.close()
