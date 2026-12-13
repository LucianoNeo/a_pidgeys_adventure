import assert from 'node:assert/strict'
import {player as p,enemies,enemyPose,restart,advance,platforms,hitDuration} from '../src/logic.js'
// Strike either side of a walking enemy, watching the actual trajectory.
for(const dir of [-1,1]){
 restart()
 const e=enemies[0],a=enemyPose(e,0),base=platforms[e.index].y
 Object.assign(p,{index:e.index,x:a.x-dir*.85,y:base,dir,vx:dir*5.45})
 const events=[]
 const step=()=>advance(1/120,0,k=>events.push(k))
 step()
 assert.equal(p.hurt,hitDuration)
 const x=p.x
 for(let i=0;i<5;i++)step()
 assert.equal(p.x,x)
 assert.equal(p.y,base)
 let peak=base,bounced=false
 for(let i=0;i<110;i++){
  step()
  peak=Math.max(peak,p.y)
  if(events.includes('land')&&p.vy>0)bounced=true
 }
 assert.ok(peak>base+.4&&peak<base+1)
 assert.ok(bounced&&p.ground&&p.immune>0)
 assert.ok((x-p.x)*dir>1&&(x-p.x)*dir<2.4)
 assert.deepEqual(events,['hurt','land'])
}
console.log('OK pausa de impacto, recuo pelos dois lados, arco, ressalto e recuperação')
for(const e of enemies){
 restart()
 const a=enemyPose(e,0)
 Object.assign(p,{index:e.index,x:a.x,y:a.y-.24,ground:false})
 platforms[e.index].taken=true
 const events=[]
 for(let j=0;j<152;j++)advance(1/120,0,kind=>events.push(kind))
 assert.equal(p.hits,1)
 assert.ok(p.ground)
 assert.equal(p.y,platforms[p.index].y)
 assert.equal(p.hearts,2)
 assert.equal(events[0],'hurt')
 assert.equal(events.filter(k=>k==='hurt').length,1)
 assert.equal(p.hurt,0)
 if(e.type==='ground')assert.deepEqual(events,['hurt','land'])
 console.log('OK colisão e retorno',e.type,e.index)
}
for(const e of enemies.filter(e=>e.type==='ground')){
 restart()
 const a=enemyPose(e,0)
 Object.assign(p,{index:e.index,x:a.x,y:a.y+.84,ground:false,vy:-3})
 platforms[e.index].taken=true
 const events=[]
 for(let j=0;j<26;j++)advance(1/120,0,kind=>events.push(kind))
 assert.deepEqual(events,['bounce'])
 assert.ok(p.vy>0)
 assert.ok(e.stun>0)
}
console.log('OK salto sobre as duas lagartas')


