import assert from 'node:assert/strict'
import {player as p,platforms,restart,advance,crown,bank,last} from '../src/logic.js'

import {riverRoute} from './rota.mjs'
// The same route must work with both fine and coarse input intervals.
for(const dt of [1/60,1/30,.05,.06,.1]){
 restart()
 const drive=riverRoute()
 let jump=false,flap=false,t=0,idx=0,win=false
 const events={jump:0,flap:0,land:0}
 let sawLesson=false,sawUnlock=false,sawGust=false,sawOpen=false
 for(let i=0;i<150/dt&&!win&&!p.fall;i++){
  const a=platforms[p.index],b=platforms[p.index+1]
  let axis=1
  if(p.index>=crown||p.collected){const act=drive(p,dt);axis=act.axis;if(act.jump)p.buffer=.132;if(act.gust)p.request=true}
  else {
  if(p.ground){
   idx=p.index;jump=flap=false;t=0
  }
  if(!jump&&b&&p.ground&&(p.x>=a.x+a.w/2-.52||a.w>8&&p.x>=a.x-2.21&&p.x<a.x)){
   p.buffer=.132;jump=p.x>a.x
  }else if(jump&&!p.ground&&!flap&&t>=.34&&b.x-b.w/2-(a.x+a.w/2)>3.05){
   p.buffer=.132;flap=true
  }
  }
  sawLesson ||= p.lesson>0
  sawUnlock ||= !!p.unlocked
  sawGust ||= !!p.gust
  sawOpen ||= !!p.open
  for(let left=dt;left>0;left-=1/120)advance(Math.min(left,1/120),axis,e=>{
   if(e==='win')win=true; if(e==='fall'||e==='hurt')console.log(dt,e,p.index,p.x,p.y,p.clock)
   if(e in events)events[e]++
  })
  if(jump)t+=dt
 }
 if(!win)console.log(p);assert.ok(win);assert.equal(p.hits,0)
 assert.ok(p.collected&&sawLesson&&sawUnlock&&sawGust&&sawOpen,JSON.stringify({collected:p.collected,sawLesson,sawUnlock,sawGust,sawOpen,p:{lesson:p.lesson,unlocked:p.unlocked,open:p.open,x:p.x,index:p.index}}))
 assert.equal(p.hearts,3)
 assert.equal(p.falls,0)
 assert.equal(events.land,last+2);assert.ok(p.checkpoint&&events.flap>=6);console.log('segundos',p.clock)
 console.log('OK',Math.round(dt*1000)+' ms',events)
}
restart()
const actions=[]
for(let i=0;i<146;i++){
 if([0,31,50].includes(i))p.buffer=.132
 advance(1/120,0,e=>actions.push(e))
}
assert.deepEqual(actions,['jump','flap','land'])
assert.ok(p.flap)
console.log('OK uma batida de asas por salto, recarregada ao pousar')
