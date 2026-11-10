import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-op2',args:['--no-sandbox','--disable-gpu'],protocolTimeout:120000})
const p = await b.newPage(); await p.setViewport({width:1440,height:900})
await p.goto(BASE+'/',{waitUntil:'networkidle2',timeout:60000}).catch(()=>{})
await new Promise(r=>setTimeout(r,1500))
await p.evaluate(async()=>{ const h=document.body.scrollHeight; for(let y=0;y<h;y+=500){window.scrollTo(0,y); await new Promise(r=>setTimeout(r,80))} window.scrollTo(0,0)})
await new Promise(r=>setTimeout(r,2500))
const rep = await p.evaluate(()=>{
  const out=[]
  document.querySelectorAll('[data-animate-stagger]').forEach(el=>{
    const par = el.parentElement
    const isNested = !!par?.closest('[data-animate-stagger]')
    out.push({
      cls: (el.className||'(none)').slice(0,50),
      parentCls: (par?.className||'(none)').slice(0,50),
      parentIsStagger: par?.hasAttribute('data-animate-stagger')||false,
      nestedInStagger: isNested,
      hasI: el.style.getPropertyValue('--rnet-stagger-i'),
      hasStep: el.style.getPropertyValue('--rnet-stagger-step'),
      anim: el.classList.contains('rnet-anim'),
      isIn: el.classList.contains('is-in'),
      kidIdx: [...el.children].slice(0,3).map(k=>k.style.getPropertyValue('--rnet-stagger-i')),
      kidAnim: [...el.children].slice(0,3).map(k=>k.classList.contains('rnet-anim')),
      kidOp: [...el.children].slice(0,3).map(k=>getComputedStyle(k).opacity),
    })
  })
  return out
})
console.log(JSON.stringify(rep,null,1))
await b.close()
