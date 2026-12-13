import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.addInitScript(()=>{
  window.starts=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.duration>10){
    const credits=document.querySelector('#credits')
    window.starts.push({duration:this.buffer.duration,opacity:credits?getComputedStyle(credits.lastElementChild).opacity:'0',level:this.bus.gain})
   }
   return start.apply(this,args)
  }
  const connect=AudioBufferSourceNode.prototype.connect
  AudioBufferSourceNode.prototype.connect=function(bus,...args){this.bus=bus;return connect.call(this,bus,...args)}
 })
 await page.goto(pathToFileURL('index.html').href+'#teste')
 await page.waitForFunction(()=>window.statusJogo&&window.starts.length===7,undefined,{timeout:90000})
 await page.waitForTimeout(500)
 const tracks=await page.evaluate(()=>window.starts.map(({duration,opacity,level})=>[duration,opacity,level.value]))
 console.log(tracks)
 assert.ok(tracks.every(t=>t[1]==='0'))
 assert.ok(tracks.slice(0,6).every(t=>t[2]===0))
 assert.ok(Math.abs(tracks[6][0]-74)<.1&&tracks[6][2]>0)
}finally{await browser.close()}
