import puppeteer from 'puppeteer-core'
const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const page=await browser.newPage(); await page.setViewport({width:1440,height:1000})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
await page.goto('http://localhost:5173/',{waitUntil:'networkidle2',timeout:60000})
await sleep(1200)
// Anonymous visitor clicks the landing "Experiences" tab.
const tabs=await page.evaluate(()=>[...document.querySelectorAll('button,a')]
  .filter(b=>b.textContent.trim()==='Experiences')
  .map(b=>({tag:b.tagName,href:b.getAttribute('href'),cls:(b.className||'').slice(0,40)})))
console.log('landing "Experiences" controls:',JSON.stringify(tabs,null,1))
await page.evaluate(()=>{const b=[...document.querySelectorAll('button,a')].filter(x=>x.textContent.trim()==='Experiences').pop(); if(b) b.click()})
await sleep(1800)
console.log('url after clicking the tab:',page.url().replace('http://localhost:5173',''))
console.log('landing experiences CTA present:',await page.evaluate(()=>/Book a live experience/i.test(document.body.innerText)))
console.log('page heading:',await page.evaluate(()=>document.querySelector('h1')?.textContent.trim().slice(0,50)||'(none)'))
await browser.close()
