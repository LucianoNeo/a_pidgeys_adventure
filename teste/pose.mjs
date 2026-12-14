import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.PIDGEY_CHROMIUM||chromium.executablePath(),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const fps=24,duel=process.argv.includes('luta'),hurt=process.argv.includes('golpe')
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 await page.addInitScript(()=>{
  const pending=[]
  window.requestAnimationFrame=f=>pending.push(f)
  let t
  window.step=dt=>{t??=performance.now();t+=dt;pending.splice(0).forEach(f=>f(t));return window.statusJogo()}
 })
 page.on("pageerror",console.log); await page.goto(pathToFileURL('index.html').href+'#teste')
 await page.waitForFunction(()=>!!window.statusJogo,null,{polling:100,timeout:90000})
 await page.evaluate(()=>{window.step(10);document.querySelector('#start').click()})
 await page.evaluate(()=>{window.step(47000);window.step(12000);window.step(5400);window.step(16)})
 for(const [i,ms] of [0,1400,950,650,550,520].entries()){
  await page.evaluate(ms=>window.step(ms),ms)
  await page.screenshot({path:'rise'+i+'.jpg'})
 }
}finally{await browser.close()}
