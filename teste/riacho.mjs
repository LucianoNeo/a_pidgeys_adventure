import assert from 'node:assert/strict'
import {platforms,log,bank,last,fragile,player as p,advance,restart,water,fork} from '../src/logic.js'
const events=[]
function step(seconds,axis=0){
 for(let k=0;k<Math.round(seconds*120);k++)advance(1/120,axis,e=>events.push(e))
}
function land(index){
 const a=platforms[index]
 Object.assign(p,{x:a.x,y:a.y+.008,vy:-2,vx:0,ground:false})
 step(.05)
 assert.equal(p.index,index)
 assert.ok(p.ground)
}
restart()
land(14);land(15);step(1.39)
assert.ok(p.crack>1&&!fragile.broken)
step(.56)
assert.ok(!p.ground&&fragile.broken)
step(1.28)
assert.ok(p.ground&&p.index===17&&p.hearts===3&&p.falls===0)
assert.ok(fragile.broken)
assert.ok(events.includes('crack')&&events.includes('snap'))
p.hearts=1;land(bank);const hp=p.hearts;assert.equal(hp,3);assert.ok(p.rest>0);step(2.7)
assert.equal(events.filter(e=>e==='checkpoint').length,1)
land(platforms.indexOf(log))
const initial=p.x
step(2)
assert.ok(Math.abs(initial-p.x)>.5&&Math.abs(log.x-p.x)<.05&&p.ground)
Object.assign(p,{x:115,y:water+.06,ground:false,vy:-1})
step(.65)
assert.equal(p.index,bank)
assert.ok(p.ground&&p.hearts===hp-1&&p.checkpoint)
assert.ok(p.waking&&p.rest>0);step(19);assert.equal(p.hearts,2)
assert.equal(p.drift,1)
assert.ok(!events.includes('win'))
// No single jump, even from the edge with the run-up and coyote grace.
const a=platforms[last-1]
restart();land(bank);step(2.7);land(last-1)
Object.assign(p,{x:a.x+a.w/2+.1,vx:5.45,clock:1.9})
step(.1,1);p.buffer=.13;step(.87,1)
assert.ok(p.index!==last)
restart()
assert.ok(!p.checkpoint&&p.drift===0&&!fragile.broken&&p.hearts===3)
land(17)
p.x=fork.x;p.y=fork.y+.007;p.vy=-2;p.ground=false
step(.05)
assert.ok(p.alternate&&p.index===18&&p.ground)
step(1.06,-1)
assert.ok(p.index===19&&!p.alternate&&p.ground)
console.log('OK bifurcação')
console.log('OK aviso, queda, retorno, checkpoint, tronco, água, pena e último vão')


for(const x of [fork.x,platforms[bank-1].x+1.99]){
 restart()
 Object.assign(p,{x:fork.x,y:fork.y+.008,vy:-2,ground:false})
 step(.05)
 assert.equal(p.index,fork.index)
 p.x=x;p.y=fork.y-.1;p.ground=false
 step(1)
 assert.equal(p.index,bank-1)
 assert.ok(p.ground&&p.hearts===3&&p.falls===0)
}
console.log('OK queda vertical até o último galho sem dano')

const shore=platforms[bank]
for(const dx of [-8.4,-7.1,-5.4,-3.6,0,3.2]){
 restart()
 Object.assign(p,{index:bank-1,x:shore.x+dx,y:shore.y+.45,vy:-10,ground:false})
 step(.09)
 assert.ok(p.index===bank&&p.ground&&p.checkpoint&&!p.falls)
 step(2.8)
 assert.equal(p.x,shore.x)
}
step(1.46,-1)
assert.ok(p.ground&&p.x<shore.x-7&&!p.falls)
step(1.64,1)
assert.ok(p.ground&&p.index===bank&&!p.falls)
step(1,1)
assert.equal(p.falls,1)
assert.equal(p.hearts,2)
console.log('OK margem inteira, ninho, caminhada e queda real na água')
