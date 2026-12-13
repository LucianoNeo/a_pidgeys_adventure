import {platforms,crown,bank,last} from '../src/logic.js'
// Input-only controller, shared between the keyboard and simulation tests.
export function riverRoute(){
 let air=0,flap=false,need=false,from=-1,run=false
 return (p,dt)=>{
  const a=p.platforms?.[p.index]??platforms[p.index],b=p.platforms?.[p.index+1]??platforms[p.index+1]
  const descent=p.index<bank
  let jump=false,axis=1
  // The feather lesson freezes movement; its final seconds show the mother.
  if(p.lesson>0)return {axis:0,jump,gust:false,lesson:true}
  // Request the gust once the lesson unlocks it. Keep still through the attack.
  if(p.unlocked&&!p.open&&!p.gust)return {axis:0,jump,gust:true}
  if(p.gust)return {axis:0,jump,gust:false}
  // The gust opens the barrier; walk beyond the last platform to finish.
  if(p.open)return {axis:p.x<lastPlatformX(p)+6?1:0,jump,gust:false}
  if(p.index===last)return {axis:p.x<a.x+.15?1:0,jump}
  if(p.ground){
   air=0;flap=false
   if(from!==p.index){run=false;from=p.index}
   if(descent){
    const dir=Math.sign(b.x-a.x)
    axis=dir
    if(dir*(p.x-a.x)>.16&&p.vx*dir>3.7){
     jump=true;need=false
    }
   }else{
    const remaining=a.x+a.w/2-p.x
    if(b.kind==='log'||a.kind==='log'||p.index===last-1){
     if(b.kind==='log'&&b.x<124.1&&Math.cos(p.clock*.85)<0)run=true
     if(a.kind==='log'&&a.x>129.4&&Math.cos(p.clock*.85)>0)run=true
     if(p.index===last-1&&Math.cos((p.clock+.88)*1.41)>.91)run=true
     if(!run&&remaining<1.46)axis=0
    }
    if(axis&&remaining<=.56){jump=true;need=b.x-b.w/2-(a.x+a.w/2)>2.92||p.index===last-1}
   }
  }else{
   axis=descent?Math.sign(b.x-a.x):1
   if(axis*(b.x-p.x)<.45)axis=0
   if(need&&!flap&&air>=.31){jump=true;flap=true}
  }
  air+=dt
  return {axis,jump,gust:false}
 }
}
function lastPlatformX(p){return (p.platforms?.at(-1)?.x??platforms.at(-1).x)}
