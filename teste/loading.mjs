import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 page.on('pageerror',e=>console.error(e.message))
 await page.addInitScript(()=>{
  const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
  Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(value){
   if(!window.releaseImage&&value.startsWith('data:image/png')){
    window.releaseImage=fail=>src.set.call(this,fail?'data:image/png;base64,AAAA':value)
   }else src.set.call(this,value)
  }})
 })
 for(const fail of [false,true]){
  if(fail)await page.reload()
  else await page.goto(pathToFileURL('index.html').href+'#teste')
  await page.waitForFunction(()=>document.querySelector('progress').value===10,null,{timeout:60000})
  if(!fail)await page.waitForTimeout(10200)
  assert.ok(await page.isVisible('#load'))
  assert.ok(await page.evaluate(()=>document.querySelector('main').inert&&!window.statusJogo))
  await page.evaluate(bad=>window.releaseImage(bad),fail)
  if(fail){
   await page.waitForSelector('#retry',{timeout:30000})
   assert.ok(await page.evaluate(()=>document.querySelector('main').inert))
   console.log('OK falha de textura bloqueia a entrada e permite tentar novamente')
  }else{
   await page.waitForFunction(()=>!!window.statusJogo,null,{timeout:60000})
   assert.equal(await page.isVisible('#load'),false)
   assert.deepEqual(await page.evaluate(()=>window.statusJogo().dex),[16,17,18,10,11,15,13,14,12,717])
   console.log('OK carregamento lento, dez modelos antes do menu')
  }
 }
}finally{await browser.close()}
