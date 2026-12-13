import {callSamples,proximity} from './cries.js'
import titleTrack from '../som/title.mp3'
import baseTrack from '../som/base.mp3'
import canopyTrack from '../som/canopy.mp3'
import riverTrack from '../som/river.mp3'
import dangerTrack from '../som/danger.mp3'
import dreamTrack from '../som/dream.mp3'
import lossTrack from '../som/loss.mp3'
import endingTrack from '../som/final.mp3'
export const epilogue=new Audio(endingTrack)
import track from '../som/voz.mp3'
import openingMusic from '../som/musica.mp3'
import openingFx from '../som/efeitos.mp3'
export const intro=new Audio(track)
const opening=[intro,new Audio(openingMusic),new Audio(openingFx)]
const channels=['voice','music','effects']
const buses={}
export const volumes={music:100,effects:100,voice:100}
let muted=false
try{
 const saved=JSON.parse(localStorage.getItem('pidgey.audio'))
 for(const key of channels)if(Number.isInteger(saved?.[key]))volumes[key]=Math.max(0,Math.min(100,saved[key]))
 muted=saved?.muted===true
}catch{}
export function applyVolume(){
 for(const key of channels){
  const value=muted?0:volumes[key]/100
  if(ctx)buses[key].gain.setTargetAtTime(value,ctx.currentTime,.025)
  else opening[channels.indexOf(key)].volume=value
 }
 if(!ctx)epilogue.volume=muted?0:volumes.voice/100
 try{localStorage.setItem('pidgey.audio',JSON.stringify({...volumes,muted}))}catch{}
 return muted
}
export function syncOpening(elapsed){
 for(const audio of opening)if(!audio.paused&&Math.abs(audio.currentTime-elapsed)>.12)audio.currentTime=elapsed
}
export function playback(film){
 enable()
 for(const audio of opening){audio.pause();audio.currentTime=0}
 if(film){
  if(ctx)arrange("film")
  if(wind){
   wind.gain.cancelScheduledValues(ctx.currentTime)
   wind.gain.setTargetAtTime(0,ctx.currentTime,.03)
  }
  if(stream)stream.gain.setTargetAtTime(0,ctx.currentTime,.03)
  for(const audio of opening)audio.play().catch(()=>{})
 }
}
let noise,ctx,out,fx,wind,stream
// Keep transient effects independent of the quieter wind and water bed.
function effectChain(ctx,destination,boost){
 const input=ctx.createGain(),limit=ctx.createDynamicsCompressor()
 input.gain.value=boost
 limit.threshold.value=-11;limit.knee.value=6;limit.ratio.value=8
 limit.attack.value=.002;limit.release.value=.13
 input.connect(limit).connect(destination)
 return input
}
export function enable(){
 if(!window.AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  for(const [i,key] of channels.entries()){
   const gain=buses[key]=ctx.createGain()
   gain.gain.value=muted?0:volumes[key]/100
   gain.connect(ctx.destination)
   opening[i].volume=1
   ctx.createMediaElementSource(opening[i]).connect(key==='effects'?effectChain(ctx,gain,2.25):gain)
  }
  epilogue.volume=1
  ctx.createMediaElementSource(epilogue).connect(buses.voice)
  out=ctx.createGain();out.gain.value=.27;out.connect(buses.effects)
  buses.score=ctx.createGain();buses.score.gain.value=.27;buses.score.connect(buses.music)
  fx=effectChain(ctx,buses.effects,1.55)
  prepareScore()
  const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  wind=ctx.createGain();wind.gain.value=0
  filter.type='lowpass';filter.frequency.value=620;source.buffer=noise=buf;source.loop=true
  const current=ctx.createBiquadFilter()
  current.type='bandpass';current.frequency.value=1830;current.Q.value=.48
  stream=ctx.createGain();stream.gain.value=0
  source.connect(current).connect(stream).connect(out)
  source.connect(filter).connect(wind).connect(out);source.start()
 }
 if(ctx.state==='suspended')ctx.resume()
}
export function mute(){
 muted=!muted
 return applyVolume()
}
function note(f,d,v=.3,wait=0,to=f,type='sine',bus=fx){
 if(!ctx||muted)return
 const osc=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime+wait
 osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+d)
 amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(v,t+.023)
 if(d<.45)amp.gain.exponentialRampToValueAtTime(v*.48,t+d*.48)
 amp.gain.exponentialRampToValueAtTime(.0001,t+d)
 osc.connect(amp).connect(bus);osc.start(t);osc.stop(t+d+.03)
}
// Breath-shaped whistles. The two birds share a contour in different registers.
function birdcall(chick,echo=false){
 if(!ctx||muted)return
 const pattern=chick?[[0,.145,1820,3050,2360],[.17,.13,2040,2670,1620]]:
  [[0,.22,1080,1780,1450],[.26,.15,1430,1940,1720],[.44,.35,1760,1590,929]]
 for(const [start,len,a,b,c] of pattern){
  for(let i=0;i<(echo?4:2);i++){
   const t=ctx.currentTime+start+(i>1?.28:0),f=i%2?2.01:1
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.frequency.setValueAtTime(a*f,t)
   osc.frequency.exponentialRampToValueAtTime(b*f,t+len*.41)
   osc.frequency.exponentialRampToValueAtTime(c*f,t+len)
   const v=(i%2?.026:.19)*(i>1?.28:1)
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(v,t+.026)
   gain.gain.linearRampToValueAtTime(v*.72,t+len*.64)
   gain.gain.exponentialRampToValueAtTime(.0001,t+len)
   osc.connect(gain).connect(fx);osc.start(t);osc.stop(t+len+.01)
  }
 }
}
function splinter(delay,hz,level,length){
 if(!ctx||muted)return
 const at=ctx.currentTime+delay
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
 src.buffer=noise;filter.type='bandpass';filter.Q.value=.78
 filter.frequency.setValueAtTime(hz,at)
 filter.frequency.exponentialRampToValueAtTime(hz*.31,at+length)
 amp.gain.setValueAtTime(0,at)
 amp.gain.linearRampToValueAtTime(level,at+.004)
 amp.gain.exponentialRampToValueAtTime(.0001,at+length)
 src.connect(filter).connect(amp).connect(fx)
 src.start(at,delay*2);src.stop(at+length)
}
export function sound(event){
 switch(event){
 case 'menuOpen':case 'menuClose':{
  const open=event==='menuOpen'
  note(open?587:880,.18,.125)
  note(open?880:587,.31,.105,.074)
  break
 }
 case 'mother':case 'chick':case 'echo':birdcall(event==='chick',event==='echo');break
 case 'gust':{
  if(!ctx||muted)break
  const t=ctx.currentTime,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=noise;f.type='bandpass';f.Q.value=.82
  f.frequency.setValueAtTime(420,t);f.frequency.exponentialRampToValueAtTime(2280,t+.17);f.frequency.exponentialRampToValueAtTime(280,t+.72)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.88,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+.76)
  s.connect(f).connect(g).connect(fx);s.start(t);s.stop(t+.8);break
 }
 case 'memory':case 'learned':case 'win':
  ;[587.33,739.99,659.26].forEach((f,i)=>note(f,3,.29,i*(event==='memory'?.59:.19)))
  break
 case 'checkpoint':
  ;[587.33,739.99,659.26].forEach((f,i)=>note(f,1.48,.27,.25*i))
  break
 case 'snap':
  splinter(0,2450,.72,.23);splinter(.039,1120,.64,.32);splinter(.092,3560,.36,.17)
  note(175,.28,.56,0,46,'triangle');note(298,.1,.25,.05,93,'triangle');break
 case 'crack':
  splinter(0,1930,.33,.18);splinter(.13,3210,.19,.14)
  note(337,.21,.18,0,112,'triangle');note(416,.27,.14,.11,87,'triangle');break
 case 'splash':
  for(let j=0;j<11;j++)note(154+j*18,.32,.19,j*.032,670+j*42)
  break
 case 'hurt':
  note(169,.27,.63,0,43,'triangle')
  note(1680,.09,.21,.037,2230);note(2120,.32,.17,.092,788)
  note(402,.16,.16,.21,177,'triangle');break
 case 'bounce':note(324,.24,.32,0,833,'triangle');break
 case 'chirp':note(1350,.21,.14,0,2230);note(1790,.25,.095,.16,1230);break
 case 'flap':note(470,.28,.19,0,901);note(702,.32,.11,.07,1320);break
 case 'jump':note(310,.21,.24,0,655);break
 case 'branchShock':
  note(126,.63,.24,0,43,'triangle')
  splinter(.015,810,.22,.39);splinter(.21,1300,.13,.32)
  break
 case 'firstLanding':
  note(175,.26,.32,0,56,'triangle')
  splinter(.013,1340,.19,.32);splinter(.09,2100,.09,.24)
  break
 case 'land':note(194,.14,.18,0,77,'triangle');break
 case 'fall':note(490,.67,.22,0,147);break
 case 'attack':note(110,2.9,.62,0,37,'triangle');note(164,3.9,.4,0,54);note(293,2,.23,0,84);break
 case 'hit':note(143,.54,.7,0,29,'triangle');break

 }
}
const arrangements={
 film:[0,0,0,0,0,0],
 menu:[0,0,0,0,0,0,1],
 woods:[.84,.86,0,0,0,0],
 descent:[.85,.42,.6,.19,0,0],
 creek:[.86,0,.96,0,0,0],
 danger:[.95,0,.27,1,0,0],
 dream:[.63,0,0,0,.91,0],
 climb:[.88,.29,.82,0,.24,0],
 narration:[.53,0,.18,0,.35,0],
 loss:[0,0,0,0,0,1],
 pause:[.53,0,0,0,.3,0]
}
let cue='menu',layers=[],defeated=false
let reveal
const menuReady=new Promise(resolve=>{reveal=resolve})
export function startMenuMusic(){reveal()}
async function prepareScore(){
 const tracks=[baseTrack,canopyTrack,riverTrack,dangerTrack,dreamTrack,lossTrack,titleTrack]
 const buffers=await Promise.all(tracks.map(url=>{
  const data=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
  return ctx.decodeAudioData(data.buffer)
 }))
 await menuReady
 const start=ctx.currentTime+.075
 layers=buffers.map((buffer,i)=>{
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=buffer;src.loop=true;src.loopEnd=Math.min(buffer.duration,i===6?74:24)
  gain.gain.value=0
  src.connect(gain).connect(buses.score)
  src.start(start)
  return gain
 })
 arrange(cue,true)
}
function arrange(next,force=false){
 if(next===cue&&!force)return
 const entering=cue==='film'&&next!=='film'
 const level=['woods','descent','creek','danger','dream'].includes(next)?1.58:2.65
 const fade=entering?.86:next==='film'?.1:next==='danger'?.18:.42
 cue=next
 const now=ctx.currentTime
 layers.forEach((bus,i)=>{
  const gain=bus.gain
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime((arrangements[next][i]??0)*level,now,fade)
 })
}
export function music(t,cold,water=0,next='woods',waterfall=false){
 if(!ctx||defeated)return
 // Start ducking just before the voice enters, then ease the water back in.
 const speaking=next==='narration'||!epilogue.paused
 const wave=Math.sin(t*2.6)
 const flow=water*(waterfall?.041+.007*wave:.093+.017*wave)
 stream.gain.setTargetAtTime(flow*(speaking?.22:1),ctx.currentTime,speaking?.09:.56)
 wind.gain.setTargetAtTime(next==='menu'?0:.092+cold*.39,ctx.currentTime,.21)
 arrange(next)
}
export function lament(play){
 defeated=play
 if(!ctx||!play)return
 stream.gain.setTargetAtTime(0,ctx.currentTime,.2)
 wind.gain.setTargetAtTime(.035,ctx.currentTime,.22)
 arrange('loss')
}

export function scoreStatus(){return {cue,players:layers.length}}

const voices=[],callBuffers=[]
export function nearby(active,p,enemies,hosts){
 if(!ctx)return
 const now=ctx.currentTime
 enemies.forEach((enemy,i)=>{
  const host=hosts[i],dx=host.position.x-p.x
  const volume=active&&!muted&&host.visible&&!enemy.stun&&!enemy.toss?
   proximity(Math.hypot(dx,host.position.y-p.y-.42)):0
  let voice=voices[i]
  if(!volume){
   if(voice){
    voice.gain.setTargetAtTime(0,now,.025)
    voice.source.stop(now+.15)
    voices[i]=null
   }
   return
  }
  if(!voice){
   const buffer=callBuffers[i]??=makeCall(i)
   const source=ctx.createBufferSource(),level=ctx.createGain(),pan=ctx.createStereoPanner()
   source.buffer=buffer;source.loop=true;level.gain.value=0
   source.connect(level).connect(pan).connect(fx)
   voice=voices[i]={source,gain:level.gain,pan:pan.pan}
   source.start()
  }
  voice.gain.setTargetAtTime(volume,now,.065)
  voice.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,dx/7)),now,.08)
 })
}
function makeCall(i){
 const data=callSamples(i,24000)
 const buffer=ctx.createBuffer(1,data.length,24000)
 buffer.copyToChannel(data,0)
 return buffer
}

// Drive the two moving sounds from the rendered positions, including pauses.
function motionBus(breeze=false){
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 const amp=ctx.createGain(),pan=ctx.createStereoPanner()
 src.buffer=noise;src.loop=true;filter.type='bandpass';filter.Q.value=breeze?.58:1.45
 amp.gain.value=0
 src.connect(filter)
 if(breeze){
  const soften=ctx.createBiquadFilter()
  soften.type='lowpass';soften.frequency.value=1350
  filter.frequency.value=620
  filter.connect(soften).connect(amp)
 }else filter.connect(amp)
 amp.connect(pan).connect(fx)
 src.start()
 return (level,hz,x)=>{
  amp.gain.setTargetAtTime(level,ctx.currentTime,breeze?.115:.038)
  filter.frequency.setTargetAtTime(hz,ctx.currentTime,.045)
  pan.pan.setTargetAtTime(Math.max(-.82,Math.min(.82,x/8)),ctx.currentTime,.06)
 }
}
let flutter,wood,previousClue
export function motionAudio(active,p,clue,branch,dt,t){
 if(!ctx)return
 const moving=active&&!muted&&clue?.visible
 if(moving&&dt>0){
  const {x,y}=clue.position
  const speed=previousClue?Math.hypot(x-previousClue.x,y-previousClue.y)/dt:0
  // Ignore the idle sway and discontinuities when switching platforms.
  const travel=speed>45?0:Math.max(0,Math.min(1,(speed-.85)/2.5))
  const distance=Math.hypot(x-p.x,y-p.y)
  const level=.085*travel*Math.max(0,1-distance/16)
  flutter??=motionBus(true)
  flutter(level,620,x-p.x)
  previousClue={x,y}
 }else if(!moving){
  if(previousClue)flutter(0,620,0)
  previousClue=null
 }
 if(active&&!muted&&branch.broken&&branch.node.visible){
  const u=Math.min(1,Math.sqrt(Math.max(0,branch.y-branch.node.position.y)/6.4))
  wood??=motionBus()
  wood((.25+.42*u)*Math.min(1,5*(1-u)),1250-960*u,branch.x-p.x)
 }else if(wood)wood(0,300,0)
}
