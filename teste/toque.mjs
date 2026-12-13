import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:800,height:450},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(pathToFileURL('index.html').href+'#teste')
 await page.locator('#load').waitFor({state:'hidden'})
 await page.locator('#credits').waitFor({state:'detached'})
 await page.tap('#help')
 await page.tap('#resume')
 await page.tap('#audio')
 assert.equal(await page.getAttribute('#audio','aria-label'),'Ligar som')
 await page.tap('#audio')
 await page.tap('#start')
 await page.waitForFunction(()=>window.statusJogo().elapsed>1.2&&window.statusJogo().track)
 assert.equal(await page.evaluate(()=>window.statusJogo().state),'film')
 if(process.argv.includes('rapido'))await page.tap('#skip')
 await page.waitForSelector('[data-state=play]',{timeout:130000})
 assert.ok(await page.isVisible('#fly'))
 assert.equal(await page.evaluate(()=>window.statusJogo().track),!process.argv.includes('rapido'))
 const fly=await page.locator('#fly').boundingBox()
 const tap=()=>page.touchscreen.tap(fly.x+fly.width/2,fly.y+fly.height/2)
 await tap()
 await page.waitForFunction(()=>!window.statusJogo().ground)
 await tap()
 await page.waitForFunction(()=>!window.statusJogo().flap)
 await page.waitForFunction(()=>window.statusJogo().ground)
 await page.tap('#stop')
 await page.tap('#again')
 assert.equal(await page.evaluate(()=>window.statusJogo().state),'play')
 assert.deepEqual(errors,[])
 console.log('OK toque, controles, áudio, pulo, batida de asas e reinício')
} finally {await browser.close()}
