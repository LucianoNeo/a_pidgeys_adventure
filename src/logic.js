export const platforms=[
 // center, landing height, width, terrain
 [0,0,6],[6.5,.5,3.25],[14.8,1.27,9.25],[25,1.72,3.5],
 [31.2,.56,3],[40.92,1.53,9.4],[49.2,2.72,2.9],[56.65,2.16,3.4],
 [62.35,1.14,3],[69.25,2.4,3.65],[77.15,2.83,5.35],
 // The descent changes direction at the outer forks.
 [83.8,-.85,3.5],[90.8,-4.5,3.3],[84.6,-8.15,3.2],[77.4,-11.8,4],
 [83.8,-15.45,3.7,'fragile'],[91.25,-19.1,3.6],[84.35,-22.75,3.6],
 [77.32,-26.4,3.7],[84.6,-30.05,3.6],[91.7,-33.7,3.8],
 [98.8,-37.35,6.4,'bank'],
 [105.2,-37.77,2.8,'rock'],[111,-37.19,2.76,'rock'],
 [117.5,-37.52,3.1,'rock'],[126.7,-37.89,4.35,'log'],
 [136,-37.45,3.3,'rock'],[141.4,-36.97,2.8,'rock'],
 [147.9,-37.41,3.24,'rock'],[154.5,-37.22,3.94,'rock'],
 [165.75,-37.1,8.6,'bank']
].map(([x,y,w,kind])=>({x,y,w,kind,homeX:x,homeY:y}))
export const last=platforms.length-1
export const crown=10,bank=21,water=-38.43
export const log=platforms.find(a=>a.kind==='log')
export const fragile=platforms.find(a=>a.kind==='fragile')
export const fork={index:18,x:90.65,w:2.95,y:platforms[18].y}
export const landingDuration=.34
export const gustCooldown=.85
// The grassy bank is made from four overlapping mounds, extending inland.
export const bankSpacing=1.74, bankMounds=4
export function bankSupports(a,x){
 const direction=a===platforms[bank]?-1:1
 const offset=(x-a.x)*direction
 return offset>=-a.w*.51-.16&&offset<=(bankMounds-1)*bankSpacing+a.w*.51+.16
}
export const player={}
const shore=platforms[last]
export const gate=shore.x+4.65
function wind(p,dt,event){
 p.cooldown=Math.max(0,p.cooldown-dt)
 if(p.request&&p.unlocked&&!p.cooldown&&!p.hurt&&!p.fall){
  p.gust={x:p.x,y:p.y+.78,dir:p.dir,t:0}
  p.cooldown=gustCooldown
 }
 p.request=false
 const g=p.gust
 if(!g)return
 if(g.t<.19){
  g.x=p.x;g.y=p.y+.78
  if(g.t+dt>=.19)event('gust')
 }
 g.t+=dt
 const reach=Math.min(6,Math.max(0,g.t-.19)*17)
 if(reach>0){
  const touches=(x,y)=> (x-g.x)*g.dir>=-.22&&(x-g.x)*g.dir<=reach+.28&&Math.abs(y-g.y)<1.72
  for(const e of enemies){
   if(e.stun)continue
   const a=enemyPose(e,p.clock)
   if(touches(a.x,a.y)){
    e.toss={...a,start:p.clock,dir:g.dir}
    e.stun=e.index===last-1&&p.collected?Infinity:3.5
    event('bounce')
   }
  }
  if(p.collected&&!p.open&&touches(gate,shore.y+1.4)){
   p.open=true;p.openedAt=p.clock;event('snap')
  }
 }
 if(g.t>=.66)p.gust=null
}
export const hitDuration=.89
export const enemies=[2,3,last-1,5,7,8].map((index,i)=>{
 const a=platforms[index],type=['ground','silk','air'][i%3]
 const x=a.x+(type==='silk'?3.24:type==='air'?3.62:0)
 return {type,index,x,y:a.y,stun:0,phase:i*2.17}
})
export const flightTime=3.45
export function enemyPose(e,t){
 if(e.toss){
  const u=t-e.toss.start
  return {...e.toss,x:e.toss.x+e.toss.dir*4*u,y:e.toss.y+3*u-8*u*u}
 }
 if(e.index===last-1){
  const u=t*1.41
  const patrol={x:e.x+.53+2.21*Math.sin(u),y:e.y+3.59+2.19*Math.cos(u),dir:Math.cos(u)>0?1:-1}
  if(!player.collected||player.lesson)return patrol
  const guard={x:shore.x+2.56+.28*Math.sin(t*3),y:shore.y+1.19+.31*Math.cos(t*3),dir:-1}
  if(!player.intercept)return guard
  const r=Math.max(0,1-player.intercept/flightTime)
  const k=Math.max(0,Math.min(1,(r-.19)/.74)),f=k*k*(3-2*k)
  const arch=Math.sin(Math.PI*f)
  return {x:patrol.x+(guard.x-patrol.x)*f+.68*arch,
    y:patrol.y+(guard.y-patrol.y)*f+2.3*arch,
    z:.46+1.13*arch,dir:r<.12?patrol.dir:r<.78?1:-1,bank:-.33*Math.sin(2*Math.PI*f)}
 }
 const phase=t*(e.type==='air'?2.14:1.68)+e.phase
 const dir=Math.cos(phase)>0?1:-1
 if(e.type==='ground')return {x:e.x+.55*Math.sin(phase),y:e.y+.274,dir}
 if(e.type==='silk')return {x:e.x+.61*Math.sin(phase),y:e.y+3.91+.53*Math.cos(phase*1.34),anchor:e.x,dir}
 return {x:e.x+.59*Math.sin(phase),y:e.y+1.47+.53*Math.sin(phase*1.34),dir}
}
export function restart(){
 Object.assign(player,{lesson:0,intercept:0,unlocked:false,collected:false,open:false,openedAt:0,arrival:0,hearts:3,defeat:0,index:0,safeIndex:0,alternate:false,checkpoint:false,rest:0,waking:false,restX:0,drift:0,crack:0,notice:0,falls:0,hits:0,clock:0,cleared:false,stride:0})
 enemies.forEach(e=>{e.stun=0;e.toss=null})
 platforms.forEach(a=>{
  a.x=a.homeX;a.y=a.homeY;a.broken=false
  if(a.item)a.item.position.x=.48
 })
 respawn()
}
export function respawn(){
 if(player.collected)player.index=last
 else if(player.checkpoint)player.index=bank
 else if(platforms[player.index].kind==='fragile')player.index=player.safeIndex
 player.crack=0;fragile.broken=false
 const a=player.index===fork.index&&player.alternate?fork:platforms[player.index]
 const safe=a.w>8&&!a.kind?(player.cleared?2.66:-2.66):0
 Object.assign(player,{hitFall:false,gust:null,cooldown:0,request:false,x:a.x+safe,y:a.y,vx:0,vy:0,dir:1,ground:true,flap:true,coyote:.1,buffer:0,wing:0,landingSpeed:0,land:0,fall:0,hurt:0,impact:null,immune:0})
}
function settle(p,waking){
 p.rest=waking?1.1:2.65;p.waking=waking;p.restX=p.x
 p.notice=2.65;p.vx=p.buffer=p.wing=0;p.dir=1
}
function arrive(p,i,event){
 p.index=i
 p.alternate=i===fork.index&&Math.abs(p.x-fork.x)<=fork.w/2+.115
 if(i===bank&&!p.checkpoint){
  p.checkpoint=true;p.hearts=3;settle(p,false);event('checkpoint')
 }
 if(platforms[i]===fragile){
  if(!p.crack){p.crack=.001;event('crack')}
 }else p.safeIndex=i
}
function terrain(dt,p,event){
 const oldX=log.x,oldY=log.y
 log.x=log.homeX+3.65*Math.sin(p.clock*.85)
 log.y=log.homeY+.105*Math.sin(p.clock*2.8)
 if(p.ground&&platforms[p.index]===log){p.x+=log.x-oldX;p.y+=log.y-oldY}
 if(p.crack&&!fragile.broken){
  p.crack+=dt
  if(p.crack>=1.86){
   fragile.broken=true;event('snap')
   if(platforms[p.index]===fragile&&p.ground){p.coyote=.12;p.ground=false}
  }
 }
 if(fragile.broken)p.crack+=dt
 if(p.checkpoint)p.drift=Math.min(1,p.drift+dt/18)
 p.notice=Math.max(0,p.notice-dt)
}
function knockback(p,a){
 const side=Math.sign(p.x-a.x)||-p.dir
 const closing=Math.max(0,-p.vx*side)
 const overhead=a.y>p.y+.94
 p.impact={x:p.x-.31*side,y:p.y+(overhead?1:.46),side,overhead,landed:false}
 p.hearts--;p.hitFall=true
 p.hurt=hitDuration;p.immune=hitDuration+.55;p.hits++
 p.dir=-side;p.buffer=p.coyote=p.land=p.wing=0;p.ground=false
 p.vx=side*(3.18+.31*closing)
 p.vy=overhead?-2.4:Math.min(6.25,4.88+.19*Math.abs(p.vy))
}
function recoil(dt,p,event){
 p.hurt=Math.max(0,p.hurt-dt)
 const age=hitDuration-p.hurt
 if(age<.052)return
 const before=p.y
 p.x+=p.vx*dt
 p.vx*=Math.exp(-(p.ground?14:1.6)*dt)
 p.vy-=22*dt;p.y+=p.vy*dt
 p.ground=false
 for(const [index,a] of platforms.entries()){
  if(a.broken||(a.kind==='bank'?!bankSupports(a,p.x):Math.abs(p.x-a.x)>a.w/2+.09)||before<a.y||p.y>a.y||p.vy>0)continue
  p.y=a.y;arrive(p,index,event);p.cleared=p.x>a.x+1.2
  if(!p.impact.landed){
   p.impact.landed=true;p.vx*=.61;p.land=.14
   p.vy=Math.abs(p.vy)*.245
   event('land')
  }else{
   p.ground=true;p.vy=0;p.flap=true
  }
  break
 }
 if(!p.hurt){
  if(!p.ground&&!platforms.some(a=>(a.kind==='bank'?bankSupports(a,p.x):Math.abs(p.x-a.x)<=a.w/2+.09)&&p.y>=a.y))respawn()
  p.impact=null;p.buffer=0
 }
}
export function advance(dt,axis,event){
 const p=player
 if(!p.hearts){
  if(p.defeat<.6){
   p.defeat+=dt
   if(p.hurt)recoil(dt,p,()=>{})
   if(p.defeat>=.6)event('gameover')
  }
  return
 }
 if(p.rest>0){
  p.rest=Math.max(0,p.rest-dt)
  const u=Math.min(1,(2.65-p.rest)/.59)
  p.x=p.restX+(platforms[bank].x-p.restX)*u*u*(3-2*u)
  p.buffer=0;p.land=0;p.notice=p.rest
  return
 }
 if(p.ground&&!p.hurt)p.hitFall=false
 if(p.lesson>0){
  const before=p.lesson
  p.lesson=Math.max(0,p.lesson-dt)
  for(const [cue,kind] of [[8.12,'mother'],[6.99,'chick'],[5.5,'gust'],[4.17,'mother'],[2.55,'gust'],[1.97,'mother'],[1.28,'chick']]){
   if(before>cue&&p.lesson<=cue)event(kind)
  }
  p.buffer=0;p.request=false
  if(!p.lesson){p.intercept=flightTime;event('approach')}
  return
 }
 if(p.intercept){
  p.intercept=Math.max(0,p.intercept-dt)
  p.buffer=0;p.request=false
  if(!p.intercept){p.unlocked=true;p.arrival=p.clock;event('learned')}
  return
 }
 p.clock+=dt
 terrain(dt,p,event)
 for(const e of enemies){
  e.stun=Math.max(0,e.stun-dt)
  if(!e.stun)e.toss=null
 }
 if(axis&&!p.hurt&&!p.fall)p.dir=Math.sign(axis)
 wind(p,dt,event)
 p.immune=Math.max(0,p.immune-dt)
 p.land=Math.max(0,p.land-dt)
 if(p.hurt>0){
  recoil(dt,p,event)
  if(p.y<water-.1){p.hurt=0;p.impact=null;p.fall=.35;p.falls++;event('fall')}
  return
 }
 if(p.fall>0){
  p.fall-=dt
  if(p.fall<=0){
   respawn()
   if(p.checkpoint&&p.index===bank)settle(p,true)
  }
  return
 }
 p.wing=Math.max(0,p.wing-dt)
 p.coyote=p.ground?.102:Math.max(0,p.coyote-dt)
 const accel=(p.ground?45:37)*dt
 p.vx+=Math.min(accel,Math.max(-accel,axis*5.45-p.vx))
 if(p.ground)p.stride+=Math.abs(p.vx)*dt*3.5
 if(p.buffer>0){
  if(p.coyote>0){
   p.land=0;p.vy=8.65;p.ground=false;p.coyote=0;p.buffer=0;event('jump')
  }else if(p.flap){
   // Preserve the lift even if the second tap arrives soon after takeoff.
   p.vy=7.45+Math.max(0,p.vy-2)*.62;p.flap=false;p.buffer=0;p.wing=.39;event('flap')
  }
  p.buffer-=dt
 }
 const prev=p.y,prevX=p.x
 p.vy-=22*dt;p.x=Math.max(-2.74,Math.min(p.open?shore.x+6.8:p.collected?gate-.78:shore.x+.32,p.x+p.vx*dt));p.y+=p.vy*dt
 const air=!p.ground;p.ground=false
 for(const [i,a] of platforms.entries()){
  // At high speed check the feet at the instant they cross the top of the branch.
  const descent=i>=crown&&i<=bank
  const pad=descent?.255:.115
  const crossed=descent&&air&&prev>=a.y&&p.y<=a.y&&prev>p.y
  const x=crossed?prevX+(p.x-prevX)*(prev-a.y)/(prev-p.y):p.x
  const sidePath=i===fork.index&&Math.abs(x-fork.x)<=fork.w/2+.115
  const supported=a.kind==='bank'?bankSupports(a,x):sidePath||Math.abs(x-a.x)<=a.w/2+pad
  if(a.broken||!supported)continue
  if(p.vy<=0&&prev>=a.y&&p.y<=a.y){
   if(air){p.landingSpeed=-p.vy;p.land=landingDuration;p.wing=0;event('land')}
   p.y=a.y;p.vy=0;arrive(p,i,event);p.ground=true;p.flap=true;p.cleared=p.x>a.x+1.2
  }
  if(i===last&&p.ground&&p.drift>=1&&p.x>=a.x-.17){
   if(!p.collected){
    p.collected=true;p.lesson=10;p.vx=p.buffer=p.land=0;p.dir=1
    event('memory');return
   }
   if(p.open&&p.x>=a.x+6){p.vx=0;event('win');return}
  }
 }
 for(const e of enemies){
  if(e.stun>0)continue
  const a=enemyPose(e,p.clock)
  const dx=Math.abs(p.x-a.x),dy=p.y+.61-a.y
  if(e.type==='ground'&&p.vy<0&&prev>=a.y+.19&&p.y<=a.y+.19&&dx<.75){
   e.stun=2.8;p.vy=4.6;p.flap=true;p.y=a.y+.2;p.ground=false;event('bounce')
   break
  }
  const rx=e.type==='ground'?.94:.71,ry=e.type==='silk'?1.08:.86
  if(e.type==='ground'&&p.y>=a.y+.19)continue
  if(!p.immune&&(dx/rx)**2+(dy/ry)**2<1){
   knockback(p,a);event('hurt');break
  }
 }
 // The zigzag has safe landings several levels below the takeoff point.
 const inRavine=p.index>=crown&&p.index<bank
 if(!p.ground&&((!inRavine&&p.y<platforms[p.index].y-5.38)||p.y<water-.1)){
  if(!p.hitFall)p.hearts--
  p.fall=.35;p.falls++;p.buffer=0;event('fall')
 }
}
