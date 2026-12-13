import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const audio=readFileSync('src/audio.js','utf8')
const chain=audio.slice(audio.indexOf('function effectChain'),audio.indexOf('export function enable'))
const sounds=audio.slice(audio.indexOf('function note'),audio.indexOf('const arrangements')).replace('export function sound','function sound')
const motion=audio.slice(audio.indexOf('function motionBus')).replace('export function motionAudio','function motionAudio')
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:chain+'\n' +sounds+motion+`
 let ctx,fx,noise,muted=false
 window.measure=async (event,level)=>{
  ctx=new OfflineAudioContext(2,48000,48000)
  noise=ctx.createBuffer(1,48000,48000)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const slider=ctx.createGain()
  slider.gain.value=level
  slider.connect(ctx.destination)
  fx=effectChain(ctx,slider,1.55)
  flutter=wood=previousClue=null
  if(event.startsWith('feather')||event==='wood'){
   const clue={visible:event.startsWith('feather'),position:{x:1,y:1}}
   const branch={broken:event==='wood',node:{visible:true,position:{y:-1.6}},x:1,y:0}
   motionAudio(true,{x:0,y:0},clue,branch,.016,.1)
   clue.position.x+=event==='featherIdle'?.01:.1
   motionAudio(true,{x:0,y:0},clue,branch,.016,.1)
  }else sound(event)
  const pcm=(await ctx.startRendering()).getChannelData(0)
  return [pcm.reduce((a,x)=>Math.max(a,Math.abs(x)),0),Math.sqrt(pcm.reduce((a,x)=>a+x*x,0)/pcm.length)]
 }
 `})
 for(const key of ['jump','land','firstLanding','flap','hurt','gust','checkpoint','chick']){
  const [peak,rms]=await page.evaluate(k=>measure(k,1),key)
  console.log(key,peak.toFixed(3),rms.toFixed(3))
  assert.ok(peak>.12&&peak<1&&rms>.022)
 }
 for(const key of ['menuOpen','menuClose','crack','snap','wood','feather']){
  const [peak,rms]=await page.evaluate(k=>measure(k,1),key)
  console.log(key,peak.toFixed(3),rms.toFixed(3))
  if(key==='feather')assert.ok(rms>.002&&rms<.02)
  else assert.ok(peak>.04&&peak<1&&rms>.008)
 }
 assert.equal((await page.evaluate(()=>measure('featherIdle',1)))[0],0)
 for(const level of [0,.5,1]){
  const [peak]=await page.evaluate(v=>measure('jump',v),level)
  if(level===0)assert.equal(peak,0)
  else assert.ok(Math.abs(peak/level-(await page.evaluate(()=>measure('jump',1)))[0])<.001)
 }
}finally{await browser.close()}
