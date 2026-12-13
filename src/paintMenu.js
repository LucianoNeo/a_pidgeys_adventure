import {canvas} from './models.js'

// A time field lets the pigment spread from the path of each brush pass.
let paintCut
function makePaper(game){
 const w=960,h=540
 const sheet=canvas(w,h,()=>{})
 sheet.id='paper'
 sheet.style.zIndex=5
 game.append(sheet)
 const ctx=sheet.getContext('2d'),pixels=ctx.createImageData(w,h)
 const ink=new Float32Array(w*h)
 let seed=53
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const noise=Float32Array.from({length:65536},()=>random()-.5)
 function grain(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,k=i+j*256
  return (1-b)*((1-a)*noise[k&65535]+a*noise[k+1&65535])+b*((1-a)*noise[k+256&65535]+a*noise[k+257&65535])
 }
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
  const u=x/w,v=y/h
  const stain=grain(x/30,y/30)+grain(x/7,y/7)*.51+grain(x/2,y/2)*.23
  const base=238+stain*11+random()*14
  pixels.data[4*k]=base
  pixels.data[4*k+1]=base-9
  pixels.data[4*k+2]=base-29
  let at=10
  for(let i=0;i<6;i++){
   const along=i%2?1-u:u
   const delta=v-(.045+i*.181+.135*(.5-u)+.056*Math.sin(4*u+i*.9))
   const bristle=grain(delta*290,i*19+along*3)
   const edge=Math.abs(delta)*6.2+.19*stain+.09*bristle
   const arrival=i*.285+along*.48+.12*edge+.055*bristle+.038*stain
   at=Math.min(at,arrival+Math.max(0,edge-.64)*.69)
  }
  ink[k]=Math.min(2.13,at)
 }
 function draw(t){
  for(let k=0;k<ink.length;k++){
   const wet=(t-ink[k])*4.6
   pixels.data[4*k+3]=wet<=0?255:wet>=1?0:255*(1-wet)**2
  }
  ctx.putImageData(pixels,0,0)
 }
 return {draw,sheet}
}

// Sweep blank paper onto the outgoing shot, then paint the next shot over it.
// Use the cinematic clock so pausing or skipping cannot leave a pending wipe.
export function paintScene(clock,cuts=[],duration=.8){
 if(paintCut)paintCut(clock,cuts,duration)
}
export async function paintMenu(game,credits,onReveal){
 const {draw,sheet}=makePaper(game)
 draw(-1)
 const parts=[...game.querySelectorAll('#cover h1 span,#cover .rule,#start,#help,header')]
 const masks=parts.map((el,i)=>{
  el.style.maskImage='linear-gradient(115deg,black 39%,transparent 50%)'
  el.style.maskSize='300% 100%'
  el.style.maskPosition='100% 0'
  return {el,start:[.95,1.14,1.42,1.75,1.94,2.16,2.18][i]}
 })
 await credits.animate([{backgroundColor:'#000'},{backgroundColor:'transparent'}],{duration:490,fill:'forwards'}).finished
 onReveal()
 // Keep the reveal independent of the 3D animation loop.
 let last=performance.now(),t=0
 await new Promise(done=>{
  const timer=setInterval(()=>{
   const now=performance.now()
   t+=Math.min(.065,(now-last)/1000);last=now
   draw(t)
   for(const {el,start} of masks){
    const u=Math.min(1,Math.max(0,(t-start)/.66))
    el.style.maskPosition=(100-100*u)+'% 0'
   }
   if(t>=2.86){clearInterval(timer);done()}
  },1000/60)
 })
 for(const {el} of masks)for(const key of ['mask-image','mask-size','mask-position'])el.style.removeProperty(key)
 sheet.hidden=true
 sheet.id='scenePaper'
 sheet.style.zIndex='auto'
 game.insertBefore(sheet,document.getElementById('cinema'))
 paintCut=(time,cuts,span)=>{
  const delta=cuts.map(at=>time-at).find(d=>d>=-span*.56&&d<span)
  sheet.hidden=delta===undefined
  if(!sheet.hidden)draw(-.14+2.5*(delta<0?-delta/.56:delta)/span)
 }
}
