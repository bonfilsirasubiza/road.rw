import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const routes = process.argv.slice(2)
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-req2',args:['--no-sandbox','--disable-gpu'],protocolTimeout:120000})
const out={}
for (const route of routes) {
  const p = await b.newPage(); await p.setViewport({width:1440,height:900})
  const fails=[]
  p.on('requestfailed', r=>fails.push('FAIL '+r.url().replace(BASE,'').slice(0,140)+' :: '+(r.failure()?.errorText)))
  p.on('response', r=>{ if(r.status()>=400) fails.push(r.status()+' '+r.url().replace(BASE,'').slice(0,140)) })
  p.on('pageerror', e=>fails.push('PAGEERROR '+e.message.slice(0,200)))
  p.on('console', m=>{ if(m.type()==='error' && !m.text().includes('Failed to load resource')) fails.push('CONSOLE '+m.text().slice(0,200)) })
  await p.goto(BASE+route,{waitUntil:'networkidle2',timeout:60000}).catch(e=>fails.push('goto:'+e.message))
  await new Promise(r=>setTimeout(r,2500))
  const meta = await p.evaluate(()=>({
    h: document.documentElement.scrollHeight,
    headerPos: document.querySelector('header')?getComputedStyle(document.querySelector('header')).position:null,
    cards: document.querySelectorAll('.rnet-card,.glass-card').length,
    anim: document.querySelectorAll('[data-animate],[data-animate-stagger]').length,
    theme: document.documentElement.className,
    h1: document.querySelector('h1')?.textContent?.trim()?.slice(0,60),
    title: document.title,
    imgs: [...document.images].map(i=>i.currentSrc||i.src).filter(s=>s&&!s.startsWith('data:')).slice(0,12),
    brokenImgs: [...document.images].filter(i=>i.complete && i.naturalWidth===0).map(i=>i.src.replace(BASE,'').slice(0,120)),
  }))
  out[route]={meta, fails:[...new Set(fails)]}
  await p.close()
}
console.log(JSON.stringify(out,null,1))
await b.close()
