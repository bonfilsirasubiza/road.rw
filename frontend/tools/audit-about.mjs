import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-nest3',args:['--no-sandbox','--disable-gpu'],protocolTimeout:180000})
const p = await b.newPage(); await p.setViewport({width:1440,height:900})
const errs=[]
p.on('pageerror',e=>errs.push('pageerror: '+e.message))
p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())})
try { await p.goto(BASE+'/about',{waitUntil:'networkidle2',timeout:60000}) } catch(e) { console.log('goto failed', e.message) }
await new Promise(r=>setTimeout(r,4000))
console.log('url=', p.url(), 'title=', await p.title())
console.log('staggers=', await p.evaluate(()=>document.querySelectorAll('[data-animate-stagger]').length))
await p.evaluate(async()=>{const h=document.body.scrollHeight; for(let y=0;y<h;y+=500){window.scrollTo(0,y); await new Promise(r=>setTimeout(r,70))} })
await new Promise(r=>setTimeout(r,2500))
const rep = await p.evaluate(()=>{
  const out=[]
  document.querySelectorAll('[data-animate-stagger]').forEach(st=>{
    const r=st.getBoundingClientRect()
    const kids=[...st.children]
    const stuck=kids.filter(k=>getComputedStyle(k).opacity==='0')
    out.push({cls:(st.className||'(none)').slice(0,44), top:Math.round(r.top), h:Math.round(r.height), anim:st.classList.contains('rnet-anim'), isIn:st.classList.contains('is-in'), kids:kids.length, stuck:stuck.length, kidCls:stuck.map(k=>(k.className||'').slice(0,40)), parent:(st.parentElement?.className||'').slice(0,40), parentStagger:st.parentElement?.hasAttribute('data-animate-stagger')||false})
  })
  document.querySelectorAll('[data-animate]').forEach(el=>{ if(getComputedStyle(el).opacity==='0') out.push({REVEAL_STUCK:(el.className||'').slice(0,50), isIn:el.classList.contains('is-in'), top:Math.round(el.getBoundingClientRect().top)}) })
  return out
})
console.log(JSON.stringify(rep,null,1))
console.log('errors:', errs.slice(0,6))
await b.close()
