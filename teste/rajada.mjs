import assert from 'node:assert/strict'
import {advance,player as p,platforms,last,enemies,enemyPose,gate,restart} from '../src/logic.js'
const bank=platforms[last]
const events=[]
function step(frames,axis=0){
 for(let n=0;n<frames;n++)advance(1/120,axis,e=>events.push(e))
}
restart()
p.request=true
step(1)
assert.equal(p.gust,null)
Object.assign(p,{index:last,x:bank.x,y:bank.y,drift:1,checkpoint:true})
step(1)
assert.equal(p.lesson,10)
p.buffer=.1;p.request=true
step(600,1)
assert.equal(p.x,bank.x)
assert.ok(!p.unlocked&&!p.gust&&!p.open)
const bee=enemies[2],base=enemyPose(bee,p.clock)
step(603)
assert.ok(p.intercept&&!p.unlocked)
let old=base
while(p.intercept){
 p.request=true;p.buffer=.13
 step(1,1)
 const pos=enemyPose(bee,p.clock)
 assert.ok(Math.hypot(old.x-pos.x,old.y-pos.y)<.14)
 assert.ok(!p.gust&&p.x===bank.x)
 old=pos
}
assert.ok(old.x>p.x&&old.x<gate)
assert.ok(p.unlocked&&!p.gust)
assert.deepEqual(events.filter(e=>['mother','chick','gust'].includes(e)),['mother','chick','gust','mother','gust','mother','chick'])
p.request=true
step(1,-1)
step(83)
assert.ok(!p.open)
p.request=true
step(1,1)
assert.ok(!p.gust)
step(27)
p.request=true
step(60)
assert.ok(p.open&&enemies[2].toss)
assert.equal(events.filter(x=>x==='snap').length,1)
step(150,1)
assert.ok(events.includes('win'))
restart()
Object.assign(p,{x:bank.x+3,y:bank.y,index:last,unlocked:true,collected:true,immune:10})
step(60,1)
assert.ok(p.x<gate&&!p.open)
console.log('OK sonho, bloqueio de comandos, direção, recarga, impacto, barreira e saída')
