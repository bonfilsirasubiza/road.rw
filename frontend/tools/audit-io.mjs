import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const route = process.argv[2] || '/'
const runs = Number(process.argv[3] || 3)

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-io',
  args: ['--no-sandbox', '--disable-gpu'],
  protocolTimeout: 180000,
})

const init = () => {
  window.__io = { observed: new Map(), calls: [], created: 0, selfTest: 0, errs: [] }
  window.addEventListener('error', (e) => window.__io.errs.push((((e.error && e.error.stack) || e.message) + '').slice(0, 500)))
  const origObserve = IntersectionObserver.prototype.observe
  const origUnobserve = IntersectionObserver.prototype.unobserve
  const OrigIO = window.IntersectionObserver
  const st = new OrigIO(() => { window.__io.selfTest += 1 }, { threshold: 0 })
  const armSelfTest = () => { try { st.observe(document.body || document.documentElement) } catch {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armSelfTest)
  else armSelfTest()

  const recFor = (t) => {
    if (!window.__io.observed.has(t)) window.__io.observed.set(t, { ops: [], calls: [] })
    return window.__io.observed.get(t)
  }

  window.IntersectionObserver = function (cb, opts) {
    const id = ++window.__io.created
    const inst = new OrigIO(function (entries, obs) {
      entries.forEach((e) => {
        const rec = recFor(e.target)
        rec.calls.push({ id, t: Math.round(performance.now()), inter: e.isIntersecting, ratio: Number.isFinite(e.ratio) ? Number(e.ratio.toFixed(3)) : null })
        window.__io.calls.push({ id, t: Math.round(performance.now()), cls: String(e.target.className || '').slice(0, 40), inter: e.isIntersecting, ratio: Number.isFinite(e.ratio) ? Number(e.ratio.toFixed(3)) : null })
      })
      return cb(entries, obs)
    }, opts)
    const obsObserve = inst.observe.bind(inst)
    const obsUnobserve = inst.unobserve.bind(inst)
    inst.observe = (t) => { recFor(t).ops.push(`o${id}`); return obsObserve(t) }
    inst.unobserve = (t) => { const r = recFor(t); r.ops.push(`u${id}`); return obsUnobserve(t) }
    return inst
  }
  window.IntersectionObserver.prototype = OrigIO.prototype
  window.IntersectionObserver.prototype.observe = function (t) { recFor(t).ops.push('oP'); return origObserve.call(this, t) }
  window.IntersectionObserver.prototype.unobserve = function (t) { recFor(t).ops.push('uP'); return origUnobserve.call(this, t) }
}

for (let run = 1; run <= runs; run++) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await page.evaluateOnNewDocument(init)
  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await new Promise((r) => setTimeout(r, 4000))
  await page.evaluate(async () => {
    const h = document.body.scrollHeight
    for (let y = 0; y < h; y += 120) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 90))
    }
  })
  await new Promise((r) => setTimeout(r, 3000))

  const out = await page.evaluate(async () => {
    const stuck = [...document.querySelectorAll('[data-animate],[data-animate-stagger]')].filter(
      (el) => getComputedStyle(el).opacity === '0',
    )
    const head = stuck[0]
    let probe = null
    if (head) {
      head.scrollIntoView({ block: 'center' })
      await new Promise((r) => setTimeout(r, 700))
      probe = await new Promise((resolve) => {
        const io = new IntersectionObserver((entries) => {
          resolve(entries.map((e) => ({ inter: e.isIntersecting, ratio: Number.isFinite(e.ratio) ? +e.ratio.toFixed(3) : null })))
          io.disconnect()
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 })
        io.observe(head)
        setTimeout(() => resolve('TIMEOUT'), 1500)
      })
    }
    return {
      meta: { created: window.__io.created, selfTest: window.__io.selfTest, errs: window.__io.errs.slice(0, 3), totalCalls: window.__io.calls.length },
      probe,
      stuck: stuck.slice(0, 4).map((el) => {
        const rec = window.__io.observed.get(el)
        return {
          cls: String(el.className || '').slice(0, 45),
          ops: rec ? rec.ops : null,
          calls: rec ? rec.calls : [],
          in: el.classList.contains('is-in'),
          anim: el.classList.contains('rnet-anim'),
          top: Math.round(el.getBoundingClientRect().top),
        }
      }),
    }
  })
  console.log(`--- run ${run} stuck=${out.stuck.length} meta=${JSON.stringify(out.meta)} probe=${JSON.stringify(out.probe)}`)
  out.stuck.forEach((s) => console.log(`    STUCK ${JSON.stringify(s)}`))
  await page.close()
}
await browser.close()
