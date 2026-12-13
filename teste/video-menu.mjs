import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const folder='producao/cache/pintura'
mkdirSync(folder,{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.addInitScript(()=>{
  const animate=Element.prototype.animate,interval=window.setInterval,timeout=window.setTimeout
  window.requestAnimationFrame=fn=>{window.nextFrame=fn;return 1}
  Element.prototype.animate=function(...args){
   const a=animate.apply(this,args)
   if(this.closest('#credits')){a.pause();a.currentTime=0;window.anim=a}
   return a
  }
  window.setTimeout=(fn,d,...args)=>d===1550?(window.release=fn,123):timeout(fn,d,...args)
  window.setInterval=(fn,d,...args)=>{
   if(Math.abs(d-1000/60)<.01&&document.querySelector('#paper')){
    window.step=fn;let clock=performance.now()
    performance.now=()=>clock
    window.advance=()=>{clock+=1000/30;fn()}
    return 123456
   }
   return interval(fn,d,...args)
  }
 })
 await p.goto(pathToFileURL('index.html').href)
 const wait=fn=>p.waitForFunction(fn,null,{polling:80,timeout:60000})
 await wait(()=>window.anim&&document.querySelector('#load').hidden)
 const shot=async i=>p.screenshot({path:folder+'/'+String(i).padStart(4,'0')+'.jpg',quality:96})
 const fade=async(start,count)=>{
  for(let i=0;i<count;i++){
   await p.evaluate(u=>window.anim.currentTime=u*window.anim.effect.getTiming().duration,i/count)
   await shot(start+i)
  }
  await p.evaluate(()=>{const a=window.anim;window.anim=null;a.finish()})
 }
 await fade(0,29)
 await wait(()=>window.release)
 await shot(29)
 const {copyFileSync}=await import('node:fs')
 for(let i=30;i<76;i++)copyFileSync(folder+'/0029.jpg',folder+'/'+String(i).padStart(4,'0')+'.jpg')
 await p.evaluate(()=>window.release())
 await wait(()=>window.anim!=null)
 await fade(76,27)
 await wait(()=>window.anim!=null)
 await fade(103,15)
 await wait(()=>!!window.advance)
 for(let i=118;i<204;i++){
  await p.evaluate(()=>window.advance())
  await shot(i)
 }
 await wait(()=>!document.querySelector('#credits'))
 console.log('reveal complete')
 for(let i=204;i<234;i++){
  await p.evaluate(()=>window.nextFrame(performance.now()))
  await shot(i)
 }
}finally{await b.close()}
