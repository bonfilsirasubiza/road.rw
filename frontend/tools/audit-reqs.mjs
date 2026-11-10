import puppeteer from 'puppeteer-core'
const BASE='http://127.0.0.1:5173', CHROME='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({executablePath:CHROME,headless:true,userDataDir:'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-req',args:['--no-sandbox','--disable-gpu'],protocolTimeout:120000})
const p = await b.newPage(); await p.setViewport({width:1440,height:900})
const fails=[]
p.on('requestfailed', r=>fails.push(r.url().slice(0,200)+' :: '+(r.failure()?.errorText)))
p.on('response', r=>{ if(r.status()>=400) fails.push(r.status()+' '+r.url().slice(0,200)) })
await p.goto(BASE+'/',{waitUntil:'networkidle2',timeout:60000}).catch(e=>fails.push('goto:'+e.message))
await new Promise(r=>setTimeout(r,4000))
console.log(JSON.stringify([...new Set(fails)],null,2))
await b.close()
