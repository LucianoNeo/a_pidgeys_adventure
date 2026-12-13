import {animateLocal} from './local.js'
import * as T from 'three'
import {group,oval,strand,cos,sin,mesh} from './models.js'
import {halo} from './forest.js'
import {enemies,enemyPose,flightTime} from './logic.js'

const ink=new T.MeshBasicMaterial({color:0x271735})
const white=new T.MeshBasicMaterial({color:0xfffbd6})
function face(g,r){
 for(let s of [-1,1]){
  const x=r*.41*s
  oval(g,ink,x,0,r*.89,r*.19,r*.29,r*.12)
  oval(g,white,x-.009,.031,r*1.01,r*.062,r*.081,r*.043)
  oval(g,ink,x,.081,r*.875,.058,.016,.022,s*.4)
 }
}
function feelers(g,r,color){
 for(let s of [-1,1]){
  strand(g,ink,[[s*.063,.14,0],[s*.122,r+.08,0],[s*.22,r+.135,0]],.014,6)
  oval(g,color,s*.221,r+.138,0,.05,.047,.05)
 }
}
function crawler(g,variant){
 const main=variant?'#e74e37':'#8a54c4',stripe=variant?'#ffa538':'#d59cfc'
 const pieces=[]
 for(let i=0;i<5;i++){
  const seg=group(g),r=.223-i*.015
  pieces.push(seg)
  oval(seg,i%2?stripe:main,0,0,0,r,r,r)
  if(i===0){
   face(seg,r);feelers(seg,r,stripe)
  }else{
   oval(seg,'#ffeb8c',0,.028,r,.047,.056,.017)
   if(variant)for(let j=-1;j<2;j++)oval(seg,'#7c2947',j*.06,r*.92,0,.046,.088,.042,-j*.52)
   else oval(seg,stripe,-.011,r,.011,.12,.06,.073,-.26)
  }
  for(const s of [-1,1])oval(seg,ink,0,-r*.91,.075*s,.069,.074,.057)
 }
 halo(g,0x352011,0,-.27,.14,1.26,.17,.65)
 return (t,a)=>{
  pieces.forEach((m,i)=>{
   const lift=Math.max(0,sin(t*9+i*1.29))
   m.position.set((.42-i*.208+.042*lift)*a.dir,.008-.015*i+lift*.065,.12-i*.028)
   m.rotation.y=.55*a.dir
  })
 }
}
function cocoon(g,v){
 const thread=mesh(g,new T.CylinderGeometry(.014,.012,1,6),new T.MeshBasicMaterial({color:0xffefc0}))
 thread.userData.keep=true
 const shell=group(g)
 const c=v?'#173e68':'#733456',rim=v?'#51ddcf':'#f87751'
 oval(shell,c,0,0,0,.345,.57,.29)
 for(let i=-2;i<=2;i++)if(i!==0){
  const w=.365-.026*i*i
  oval(shell,i%2?rim:c,0,i*.191,0,w,.161,w*.87,i%2?.21:-.21)
  oval(shell,'#ffe19a',0,i*.191+.037,w*.875,w*.68,.018,.015,.2)
 }
 face(shell,.313)
 for(let s of [-1,1]){
  oval(shell,rim,s*.17,.474,0,.096,.23,.072,-s*.75)
  oval(shell,rim,s*.13,-.414,0,.079,.232,.077,s*.44)
 }
 return (t,a)=>{
  const dx=a.anchor-a.x
  thread.scale.y=Math.hypot(dx,8);thread.position.set(dx/2,4,0);thread.rotation.z=-Math.atan2(dx,8)
  shell.rotation.z=-Math.atan2(dx,5)+.07*sin(4*t)
  shell.rotation.y=.22*sin(t*2)
 }
}
function flyer(g,v){
 const base=v?'#183667':'#4c1939',accent=v?'#10ccb9':'#ff7038',light=v?'#ffeca0':'#ffd97a'
 const wings=[]
 for(let s of [-1,1]){
  const w=group(g,s*.064,0,-.03)
  wings.push(w)
  if(v){
   for(let j of [1,-1]){
    const lobe=group(w,s*(j>0?.335:.284),j>0?.254:-.175,0)
    lobe.rotation.z=s*j*.76
    oval(lobe,base,0,0,0,.457,.247,.05)
    oval(lobe,accent,-s*.017,0,.02,.384,.209,.04)
    oval(lobe,base,s*.119,.014,.057,.124,.097,.028)
    oval(lobe,light,s*.139,.023,.08,.066,.056,.02)
    for(let k=-1;k<2;k++)oval(lobe,light,s*.32,k*.084,.054,.022,.02,.014)
   }
  }else{
   oval(w,'#ffd680',.35*s,.18,0,.424,.158,.027,s*.56)
   oval(w,'#fff6d4',.35*s,.2,.012,.32,.095,.026,s*.56)
   oval(w,'#ff9546',.29*s,.028,-.02,.33,.089,.02,s*.19)
  }
 }
 oval(g,base,0,-.1,.03,.176,.318,.166)
 for(let i=0;i<3;i++)oval(g,i%2?light:accent,0,-.096-.106*i,.068,.174-.024*i,.065,.135)
 const head=group(g,0,.124,.174)
 oval(head,v?base:accent,0,0,0,.23,.204,.221)
 face(head,.223);feelers(head,.2,light)
 return (t,a)=>{
  g.rotation.z=-.135*sin(3*t)
  g.rotation.y=a.dir*.37
  wings.forEach((w,i)=>{
   const beat=sin((v?12:37)*t)
   w.rotation.y=(i?1:-1)*(.66+.59*beat)
   w.rotation.z=(i?1:-1)*beat*.29
  })
 }
}
export function createInsects(scene){
 const roots=enemies.map((e,i)=>{
  const g=group(scene)
  const pose=({ground:crawler,silk:cocoon,air:flyer})[e.type](g,i>=3)
  g.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=true})
  return {g,pose}
 })
 const draw=(active,p,dt)=>{
  roots.forEach(({g,pose},i)=>{
   const e=enemies[i]
   g.visible=active&&Math.abs(e.x-p.x)<14&&(!e.toss||p.clock-e.toss.start<1.15)
   if(!g.visible)return
   const a=enemyPose(e,p.clock)
   g.position.set(a.x,a.y,a.z??.46)
   g.rotation.z=e.toss?-e.toss.dir*8*(p.clock-e.toss.start):(a.bank??0)
   g.scale.y=e.stun&&!e.toss?.24:1
   if(e.stun&&!e.toss)g.position.y-=.216
   pose(p.clock,a)
   animateLocal(g,dt,a.dir,e.type==='air'?'fly':e.type==='ground'?'walk':'idle',0,0,e.type==='silk'?1.45:.6,p.clock+(p.intercept||p.unlocked?flightTime-p.intercept:0))
  })
 }
 draw.hosts=roots.map(r=>r.g)
 return draw
}


