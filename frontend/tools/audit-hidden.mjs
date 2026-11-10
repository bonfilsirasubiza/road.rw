import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-op3',args:['--no-sandbox','--disable-gpu'],protocolTimeout:120000})
const p = await b.newPage(); await p.setViewport({width:1440,height:900})
for (const route of process.argv.slice(2)) {
  await p.goto(BASE+route,{waitUntil:'networkidle2',timeout:60000}).catch(()=>{})
  await new Promise(r=>setTimeout(r,3500))
  const rep = await p.evaluate(()=>{
    const hidden=[]
    document.querySelectorAll('[data-animate],[data-animate-stagger]').forEach(el=>{
      const r=el.getBoundingClientRect()
      if (r.top > window.innerHeight*1.2) {
        hidden.push({cls:(el.className||'').slice(0,34), op:getComputedStyle(el).opacity, anim:el.classList.contains('rnet-anim'), isIn:el.classList.contains('is-in'), top:Math.round(r.top)})
      }
    })
    const kidHidden=[]
    document.querySelectorAll('[data-animate-stagger]').forEach(el=>{
      const r=el.getBoundingClientRect()
      if (r.top < window.innerHeight*1.2) {
        ;[...el.children].forEach(k=>{ if(getComputedStyle(k).opacity!=='1') kidHidden.push({parent:(el.className||'').slice(0,30), op:getComputedStyle(k).opacity, isIn:el.classList.contains('is-in')}) })
      }
    })
    return {belowFoldCount:hidden.length, belowFoldSample:hidden.slice(0,6), visibleStaggerKidsHidden:kidHidden.slice(0,6)}
  })
  console.log(route, JSON.stringify(rep))
}
await b.close()
