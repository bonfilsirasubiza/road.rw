import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-strand',args:['--no-sandbox','--disable-gpu'],protocolTimeout:180000})
for (const route of process.argv.slice(2)) {
  const p = await b.newPage(); await p.setViewport({width:1440,height:900})
  await p.goto(BASE+route,{waitUntil:'networkidle2',timeout:60000}).catch(()=>{})
  await new Promise(r=>setTimeout(r,3500))
  await p.evaluate(async()=>{const h=document.body.scrollHeight; for(let y=0;y<h;y+=500){window.scrollTo(0,y); await new Promise(r=>setTimeout(r,70))} })
  await new Promise(r=>setTimeout(r,2500))
  const rep = await p.evaluate(()=>{
    const stuck=[]
    document.querySelectorAll('[data-animate],[data-animate-stagger]').forEach(el=>{
      if (getComputedStyle(el).opacity!=='0') return
      const st = el.matches('[data-animate-stagger]') ? el : el.closest('[data-animate-stagger]')
      const rect = el.getBoundingClientRect()
      stuck.push({
        el:(el.className||el.tagName).slice(0,44),
        tag:el.tagName, op:getComputedStyle(el).opacity,
        top:Math.round(rect.top), h:Math.round(rect.height), w:Math.round(rect.width),
        anim:el.classList.contains('rnet-anim'), isIn:el.classList.contains('is-in'),
        hasDataAnimate:el.hasAttribute('data-animate'),
        st: st ? {
          cls:(st.className||'(none)').slice(0,44),
          anim:st.classList.contains('rnet-anim'), isIn:st.classList.contains('is-in'),
          op:getComputedStyle(st).opacity,
          h:Math.round(st.getBoundingClientRect().height),
          w:Math.round(st.getBoundingClientRect().width),
          kidOps:[...st.children].map(k=>getComputedStyle(k).opacity).join(','),
          step: st.style.getPropertyValue('--rnet-stagger-step'),
          idx: st.style.getPropertyValue('--rnet-stagger-i'),
          isNested: !!st.parentElement?.closest('[data-animate-stagger]'),
          selfStagger: st.hasAttribute('data-animate-stagger'),
        } : null,
      })
    })
    return stuck
  })
  console.log('==', route); console.log(JSON.stringify(rep,null,1))
  await p.close()
}
await b.close()
