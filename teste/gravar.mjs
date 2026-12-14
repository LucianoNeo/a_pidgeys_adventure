import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {last} from '../src/logic.js'
const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling']})
try{
const size={width:1280,height:720}
const page=await b.newPage({viewport:size,recordVideo:{dir:'teste/raw',size}})
page.on('pageerror',console.error)
page.on('console',m=>{if(m.text().startsWith('MARK'))console.log(m.text())})
await page.addInitScript({content:`const platforms=[],last=${last},bank=21,crown=10;
${readFileSync('teste/rota.mjs','utf8').split('\n').slice(1).join('\n').replace('export function','function')}
const connect=AudioNode.prototype.connect
AudioNode.prototype.connect=function(dest,...args){
 if(dest===this.context.destination){
 if(!window.mix){
 window.mix=this.context.createMediaStreamDestination()
 window.parts=[]
 window.rec=new MediaRecorder(mix.stream,{audioBitsPerSecond:192000})
 rec.ondataavailable=e=>parts.push(e.data)
 rec.start(1000)
 window.audioStart=performance.now()
 }
 return connect.call(this,mix,...args)
 }
 return connect.call(this,dest,...args)
}
let prev=0,key='',air=0,jump=false,flap=false,mark='',end=false
const drive=riverRoute()
function send(code,down){window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true}))}
function tap(code){send(code,true);send(code,false)}
function run(ms){
 requestAnimationFrame(run)
 if(!window.statusJogo)return
 const p=statusJogo(),dt=Math.min(.115,(ms-prev)/1000);prev=ms
 let tag=p.state+' '+p.index+' '+p.hearts+' '+!!p.lesson+' '+!!p.open
 if(tag!==mark){mark=tag;console.log('MARK',ms/1000,tag)}
 if(p.state==='ending'){end=true;if(p.finish>25.8)window.done=true}
 if(end&&p.state==='title')window.done=true
 if(p.state!=='play')return
 const a=p.platforms[p.index],b=p.platforms[p.index+1]
 let act={axis:1}
 if(p.index>=10||p.collected)act=drive(p,dt)
 else{
 if(p.ground){jump=flap=false;air=0}
 if(p.ground&&b&&(p.x>=a.x+a.w/2-.52||a.w>8&&p.x>=a.x-2.21&&p.x<a.x)){act.jump=true;jump=p.x>a.x}
 else if(jump&&!p.ground&&!flap&&air>=.34&&b.x-b.w/2-(a.x+a.w/2)>3.05){act.jump=true;flap=true}
 if(jump)air+=dt
 }
 let k=act.axis===1?'KeyD':act.axis===-1?'KeyA':''
 if(k!==key){if(key)send(key,false);if(k)send(k,true);key=k}
 if(act.jump)tap('Space')
 if(act.gust)tap('KeyX')
}
requestAnimationFrame(run)`})
await page.goto(pathToFileURL('index.html').href+'#teste')
await page.waitForFunction(()=>window.statusJogo!==undefined,null,{timeout:90000})
await page.waitForTimeout(3700)
await page.locator('#start').click()
await page.waitForFunction(()=>window.done,null,{timeout:245000}).catch(()=>console.log('timeout'))
const audio=await page.evaluate(async()=>{await new Promise(r=>{rec.onstop=r;rec.stop()});return await new Promise(r=>{let reader=new FileReader;reader.onload=()=>r(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(parts))})})
console.log(await page.evaluate(()=>[audioStart,performance.now()]))
writeFileSync('teste/sound.webm',Buffer.from(audio,'base64'))
await page.close()
await page.video().saveAs('teste/full.webm')
}finally{await b.close()}

