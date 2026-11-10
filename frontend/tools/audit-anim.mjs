import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-op',args:['--no-sandbox','--disable-gpu'],protocolTimeout:120000})
const p = await b.newPage(); await p.setViewport({width:1440,height:900})
for (const route of process.argv.slice(2)) {
  await p.goto(BASE+route,{waitUntil:'networkidle2',timeout:60000}).catch(()=>{})
  await new Promise(r=>setTimeout(r,2000))
  // scroll through the page so observers fire
  await p.evaluate(async()=>{ const h=document.body.scrollHeight; for(let y=0;y<h;y+=600){window.scrollTo(0,y); await new Promise(r=>setTimeout(r,90))} })
  await new Promise(r=>setTimeout(r,2500))
  const rep = await p.evaluate(()=>{
    const out=[]
    document.querySelectorAll('[data-animate-stagger]').forEach(el=>{
      const kids=[...el.children]
      out.push({
        cls: el.className.slice(0,40),
        anim: el.classList.contains('rnet-anim'),
        isIn: el.classList.contains('is-in'),
        kidOpacities: kids.slice(0,4).map(k=>getComputedStyle(k).opacity),
        kidCount: kids.length,
      })
    })
    const reveals=[]
    document.querySelectorAll('[data-animate]').forEach(el=>{ reveals.push({isIn:el.classList.contains('is-in'),anim:el.classList.contains('rnet-anim'),op:getComputedStyle(el).opacity, t:(el.textContent||'').trim().slice(0,30)}) })
    return {staggers:out, revealSample: reveals.slice(0,10), revealTotal: reveals.length}
  })
  console.log(route, JSON.stringify(rep,null,1))
}
await b.close()
