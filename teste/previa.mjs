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
 await page.goto(pathToFileURL('index.html').href+'#teste')
 await page.waitForFunction(()=>!!window.statusJogo,null,{polling:100,timeout:90000})
 await page.evaluate(()=>{window.step(10);document.querySelector('#start').click()})
 if(duel){
  await page.addStyleTag({content:'header,#skip{display:none!important}'})
  await page.evaluate(()=>window.step(47000))
 }
 const frame=()=>page.evaluate(delta=>window.step(delta),1000/fps)
 let p
 if(!duel)for(let n=0;n<19;n++)p=await page.evaluate(()=>window.step(110))
 const video=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-',...(duel?['-f','lavfi','-i','anullsrc=r=48000:cl=stereo']:['-an']),'-t',String(duel?24.5:9),...(duel?['-af','afade=in:d=0.2,afade=out:st=23.8:d=0.6','-c:a','aac','-b:a','128k']:[]),'-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',duel?'teste/batalha.mp4':hurt?'teste/golpe.mp4':'teste/percurso.mp4'],{stdio:['pipe','ignore','inherit']})
 let count=0,sky=0,second=false,need=false
 await page.keyboard.down('KeyD')
 try{
 for(let i=0;i<fps*(duel?25:9);i++){
  if(!duel){
  const a=p.platforms[p.index],b=p.platforms[p.index+1]
  if(p.ground&&(!hurt||p.index<2)){
   sky=0;second=false
   if(p.x>=a.x+a.w/2-.52||a.w>8&&p.x>=a.x-2.21&&p.x<a.x){
    await page.keyboard.press('Space')
    need=p.x>a.x&&b.x-b.w/2-(a.x+a.w/2)>3.05
   }
  }else if(need&&!second&&sky>=.33){
    await page.keyboard.press('Space');second=true
  }
  }
  p=await frame()
  sky+=1/fps
  if(hurt&&p.hits){
   if(p.hits===1)await page.keyboard.up('KeyD')
   if(!p.hurt&&p.ground){assert.equal(p.hits,1);if(i>fps*4.4)break}
 }else if(!duel)assert.equal(p.falls+p.hits,0)
  if(hurt&&i<fps*1.65)continue
  const jpg=await page.screenshot({type:'jpeg',quality:92})
  if(!video.stdin.write(jpg))await once(video.stdin,'drain')
  count++
  if(i%48===0)console.log(i,p.index,p.x)
  if(p.x>44)break
 }
 }finally{video.stdin.end();await once(video,'close')}
 if(hurt){assert.equal(p.hits,1);assert.ok(p.ground&&!p.hurt)}
 console.log('Frames',count)
}finally{await browser.close()}

