import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-trace2',args:['--no-sandbox','--disable-gpu'],protocolTimeout:180000})

const init = () => {
  window.__trace = []
  const seen = new Set()
  const label = (el) => `${el.tagName}.${String(el.className||'').split(' ').slice(0,3).join('.')}`
  const log = (el, why) => window.__trace.push({ t: Math.round(performance.now()), why, cls: label(el), top: Math.round(el.getBoundingClientRect().top) })
  const watch = (el) => {
    if (seen.has(el)) return
    seen.add(el)
    new MutationObserver((recs) => {
      recs.forEach((r) => {
        if (r.attributeName !== 'class') return
        const now = r.target.getAttribute('class') || '', before = r.oldValue || ''
        const a0 = before.includes('rnet-anim'), a1 = now.includes('rnet-anim')
        const i0 = before.includes('is-in'), i1 = now.includes('is-in')
        if (a0 !== a1 || i0 !== i1) log(r.target, `${a0?'-':'+'}anim ${i0?'-':'+'}is-in`)
      })
    }).observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true })
  }
  const scan = () => document.querySelectorAll('[data-animate],[data-animate-stagger]').forEach(watch)
  scan()
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true })
}

const route = process.argv[2] || '/'
for (let run = 1; run <= 4; run++) {
  const p = await b.newPage(); await p.setViewport({width:1440,height:900})
  await p.evaluateOnNewDocument(init)
  await p.goto(BASE+route,{waitUntil:'networkidle2',timeout:60000}).catch(()=>{})
  await new Promise(r=>setTimeout(r,3500))
  await p.evaluate(async()=>{const h=document.body.scrollHeight; for(let y=0;y<h;y+=500){window.scrollTo(0,y); await new Promise(r=>setTimeout(r,70))} })
  await new Promise(r=>setTimeout(r,2500))
  const res = await p.evaluate(() => {
    const stuck = [...document.querySelectorAll('[data-animate],[data-animate-stagger]')].filter(el=>getComputedStyle(el).opacity==='0').map(el=>`${el.tagName}.${String(el.className||'').slice(0,50)}`)
    const kidStuck = [...document.querySelectorAll('[data-animate-stagger]')].filter(st=>st.classList.contains('is-in')===false).map(st=>({st:String(st.className).slice(0,50), anim:st.classList.contains('rnet-anim'), h:Math.round(st.getBoundingClientRect().height), top:Math.round(st.getBoundingClientRect().top), kids:[...st.children].map(k=>getComputedStyle(k).opacity).join(',')}))
    return { stuck, kidStuck, trace: window.__trace }
  })
  console.log(`--- run ${run}: stuck=${res.stuck.length} containerNotIn=${res.kidStuck.length}`)
  if (res.stuck.length || res.kidStuck.length) {
    console.log('stuck:', JSON.stringify(res.stuck))
    console.log('containers:', JSON.stringify(res.kidStuck))
    console.log('trace tail:')
    res.trace.slice(-40).forEach(x=>console.log(' ', x.t, x.why, '|', x.cls, 'top', x.top))
    await p.close(); break
  }
  await p.close()
}
await b.close()
