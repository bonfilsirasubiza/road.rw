import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-trace',args:['--no-sandbox','--disable-gpu'],protocolTimeout:180000})
const p = await b.newPage(); await p.setViewport({width:1440,height:900})
const route = process.argv[2] || '/how-it-works'
await p.goto(BASE+route,{waitUntil:'networkidle2',timeout:60000}).catch(()=>{})
await new Promise(r=>setTimeout(r,2500))
await p.evaluate(() => {
  window.__trace = []
  const seen = new WeakSet()
  const log = (el, why) => {
    const cs = el.getAttribute('class') || ''
    window.__trace.push({ t: Math.round(performance.now()), why, cls: cs.slice(0, 70), top: Math.round(el.getBoundingClientRect().top), h: Math.round(el.getBoundingClientRect().height) })
  }
  const watch = (el) => {
    if (seen.has(el)) return
    seen.add(el)
    log(el, 'start')
    new MutationObserver((recs) => {
      recs.forEach((r) => {
        if (r.attributeName !== 'class') return
        const now = (r.target.getAttribute('class') || '')
        const before = (r.oldValue || '')
        const hadAnim = before.includes('rnet-anim'), hasAnim = now.includes('rnet-anim')
        const hadIn = before.includes('is-in'), hasIn = now.includes('is-in')
        if (hadAnim !== hasAnim || hadIn !== hasIn) log(r.target, `${hadAnim ? '-' : ''}${hasAnim ? '+' : ''}anim ${hadIn ? '-' : ''}${hasIn ? '+' : ''}is-in`)
      })
    }).observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true })
  }
  document.querySelectorAll('[data-animate-stagger]').forEach(watch)
  window.__watchAll = () => document.querySelectorAll('[data-animate-stagger]').forEach(watch)
  const mo2 = new MutationObserver(() => window.__watchAll())
  mo2.observe(document.body, { childList: true, subtree: true })
})
await p.evaluate(async()=>{const h=document.body.scrollHeight; for(let y=0;y<h;y+=500){window.scrollTo(0,y); await new Promise(r=>setTimeout(r,70))} })
await new Promise(r=>setTimeout(r,2500))
const res = await p.evaluate(() => ({
  stuck: [...document.querySelectorAll('[data-animate-stagger] *')].filter(el=>getComputedStyle(el).opacity==='0').length,
  trace: window.__trace,
}))
console.log('route', route, 'stuck', res.stuck)
res.trace.filter(x=>x.why!=='start').forEach(x=>console.log(x.t, x.why, '|', x.cls))
await b.close()
