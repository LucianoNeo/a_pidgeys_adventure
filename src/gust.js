import {leaf,barricade} from './botany.js'
import {paintSurface} from './paint.js'
import * as T from 'three'
import {mesh,group,oval,strand,canvas,tex,ease,sin,cos} from './models.js'
import {player as p,gate,last,platforms} from './logic.js'
import {halo} from './forest.js'

function breeze(parent){
 const root=group(parent)
 // Each strip follows a different curling streamline, tapered at both ends.
 const tails=Array.from({length:6},(_,i)=>{
  const geo=new T.PlaneGeometry(1,1,42,1)
  const m=mesh(root,geo,new T.MeshBasicMaterial({color:i%2?0xfffee4:0x86fbea,transparent:true,side:T.DoubleSide,depthWrite:false}))
  m.frustumCulled=false
  return m
 })
 const ring=mesh(root,new T.TorusGeometry(1,.024,6,64),new T.MeshBasicMaterial({color:0xeaffff,transparent:true,depthWrite:false}))
 ring.rotation.y=1.31
 const glow=halo(root,'#a4ffed',0,0,0,3,3,.5)
 const flecks=Array.from({length:22},(_,i)=>leaf(root,i,.25))
 return (x,y,d,t)=>{
  root.visible=t>=-.39&&t<1.26
  if(!root.visible)return
  const travel=Math.max(0,Math.min(1,t)),power=ease(-.39,0,t)*(1-ease(.88,1.26,t))
  root.position.set(x+d*travel*6,y,.36)
  root.scale.x=d
  const radius=.21+.27*power+.8*travel
  ring.scale.setScalar(radius);ring.material.opacity=.72*power
  glow.material.opacity=.62*power
  flecks.forEach((m,i)=>{
   const a=i*2.4+9*t,r=radius*(.7+.54*sin(i))+(1-power)*1.3
   m.position.set(-travel*(i%8)*.4+.25*sin(a),r*sin(a),r*cos(a))
   m.rotation.set(a,i,a*2);m.scale.setScalar(power)
  })
  tails.forEach((m,i)=>{
   const pos=m.geometry.attributes.position
   for(let j=0;j<=42;j++){
    const v=j/42,a=i*2.4+9*t-v*(3.1+sin(t*6+i)),r=radius*(1-.64*v)
    const width=Math.sin(Math.PI*v)**.62*(i%2?.034:.085)
    for(let side=0;side<2;side++){
     const b=r+(side?width:-width)
     pos.setXYZ(j+43*side,-v*Math.min(3.7,travel*6+.25),b*sin(a),b*cos(a))
    }
   }
   pos.needsUpdate=true;m.material.opacity=power*(i%2?.98:.66)
  })
 }
}
export function gustEffects(scene){
 const wind=breeze(scene),wall=group(scene,gate,platforms[last].y,0)
 const stems=Array.from({length:5},(_,i)=>barricade(wall,i))
 const burst=group(scene,gate,platforms[last].y+1.2,.5)
 const flash=halo(burst,'#fff7be',0,0,0,4,4)
 const chips=Array.from({length:34},(_,i)=>leaf(burst,i,.26))
 return active=>{
  const g=p.gust,u=p.open?p.clock-p.openedAt:0
  burst.visible=active&&p.open&&u<.93
  if(burst.visible){
   flash.material.opacity=1-ease(0,.23,u)
   chips.forEach((m,i)=>{
    m.position.set(u*(3+6*cos(i*4)),u*(4+6*sin(i*4))-9*u*u,u*4*sin(i))
    m.rotation.set(i+u*11,i,u*16+i)
    const size=1-ease(.52,.92,u);m.scale.setScalar(size)
   })
  }
  wall.visible=active&&u<1.6
  if(wall.visible)stems.forEach((m,i)=>{
   m.position.set((i-2)*.34+u*(2+i*.45),u*(3+i*.49)-10*u*u,.51*sin(i*4)+u*sin(i)*2)
   m.rotation.z=[-.32,.21,-.18,.37,-.24][i]-u*(2+i*.44)
  })
  wind(g?.x,g?.y,g?.dir,active&&g?(g.t-.19)*17/6:-1)
 }
}
export function beat(actor,t,slow=false){
 const q=actor.root.userData.pose
 const a=slow?t:t*2.2
 if(a<-.7||a>.95)return
 const load=ease(-.68,-.24,a)*(1-ease(-.16,.055,a))
 const rise=ease(-.48,-.04,a),strike=ease(-.045,.17,a)
 const settle=ease(.31,.84,a),push=strike*(1-settle)
 const lift=sin(Math.PI*ease(-.12,.58,a))
 const land=sin(Math.PI*ease(.51,.85,a))
 q.flight=Math.max(q.flight,.8*rise*(1-settle))
 q.gustFlap=1.14*rise-2.1*strike+1.25*ease(.18,.49,a)-.29*settle
 q.thrust=push
 q.tilt+=.32*load-.48*push+.12*land
 q.look+=.2*load-.18*push
 q.call=Math.max(q.call,.94*rise*(1-ease(.13,.37,a)))
 if(load>.82)q.face='focus'
 if(land>.7)q.face='joy'
 actor.root.position.y+=lift*(slow?.43:.18)
 actor.root.position.x+=q.dir*(.13*push-.11*load-.09*land)
 actor.root.scale.y*=1-.15*load+.08*lift-.12*land
}
export function createDream(){
 const sky=new T.Scene()
 sky.background=tex(canvas(1024,640,(c,w,h)=>{
  const wash=c.createLinearGradient(0,0,0,h)
  ;['#405a80','#97ccc8','#ffedbc','#fae8ce','#a7bcd0'].forEach((v,i)=>wash.addColorStop(i/4,v))
  c.fillStyle=wash;c.fillRect(0,0,w,h)
  for(let i=0;i<70;i++){
   const x=w*(.5+.51*cos(i*32)),y=h*(.56+.38*sin(i*2)),r=18+95*(1+cos(i*3))
   const a=c.createRadialGradient(x,y,0,x,y,r)
   a.addColorStop(0,'#fff7cc48');a.addColorStop(1,'#fffce000')
   c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2)
  }
 }))
 sky.add(new T.HemisphereLight(0xfff5e3,0xe2c7e3,2.2))
 const sun=new T.DirectionalLight(0xffdfa1,2.8);sun.position.set(-3,6,3);sky.add(sun)
 halo(sky,'#fff9db',-1.45,1,-1,6,6,.92)
 for(const x of [-1.18,.48]){
  const m=halo(sky,'#806085',x,0,0,2,1,.32);m.rotation.x=-Math.PI/2
 }
 const breezeA=breeze(sky),breezeB=breeze(sky)
 const dust=Array.from({length:90},(_,i)=>oval(sky,new T.MeshBasicMaterial({color:i%3?0xfff8dc:0xffdc94}),0,0,0,.018,.023,.018))
 const leaves=Array.from({length:27},(_,i)=>leaf(sky,i,.29+.105*cos(7*i)))
 function draw(t,place,ma,baby){
  const show=t>1&&t<9
  if(!show)return
  const a=t-4.5,b=t-7.45
  const turn=ease(2.6,3.43,t),copy=ease(5.6,6.34,t)
  ma.root.visible=true
  const nuzzle=sin(Math.PI*ease(1.43,3.18,t)),nod=sin(Math.PI*ease(8.05,8.87,t))
  const chirps=(start,notes)=>notes.reduce((v,[delay,len])=>v+.76*sin(Math.PI*ease(start+delay,start+delay+len,t)),0)
  const song=[[0,.22],[.26,.15],[.44,.35]]
  const talk=chirps(1.88,song)+chirps(5.83,song)+chirps(8.03,song)
  place(ma,-1.18+.41*nuzzle,.05*sin(t*3),-.15,1.07,1,0,0,-.24*nuzzle-.13*nod,-.31*(1-turn)-.34*nuzzle-.28*nod,0,.52+.22*turn,0,talk)
  ma.root.userData.pose.glance=.28*sin(t*2)*talk
  beat(ma,a,true)
  const hop=sin(Math.PI*copy)
  place(baby,.42+.36*copy,.23*hop,1.08,.81,copy<.5?-1:1,.28*hop,0,0,.32*(1-copy),0,.56+1.01*hop)
  baby.root.visible=true
  const child=baby.root.userData.pose
  const duck=sin(Math.PI*ease(4.52,5.33,t))
  child.call=Math.max(child.call,chirps(3.01,[[0,.145],[.17,.13]])+chirps(8.72,[[0,.145],[.17,.13]]))
  child.heading=-1.01+2.02*copy
  child.look+=.29*nuzzle+.38*turn*(1-copy)-.34*duck
  child.glance=.54*ease(4.48,5.21,t)*(1-copy)-.42*ease(8.03,8.64,t)
  child.tilt-=.32*duck
  baby.root.scale.y*=1-.21*duck
  if(duck>.69||nod>.67)child.face='joy'
  beat(baby,b,true)
  if(t>8.15)ma.root.userData.pose.face='joy'
  breezeA(-.62,1.62,1,a/.92);breezeB(1.04,1.02,1,b/.81)
  leaves.forEach((m,i)=>{
   const u=ease(i*.014,.98+i*.014,i<14?a-.19:b-.08)
   m.position.set(1.96+.55*cos(7*i+t)+u*4,1.15+.56*sin(i*4+t)+u*(.7+sin(i))+.78*sin(u*7+i)*sin(Math.PI*u),.84*sin(6*i)+u*cos(i)+sin(8*u)*sin(Math.PI*u))
   m.rotation.set(.8*sin(i+t*2),.62*cos(i+t),t*.64+i+u*8)
  })
  dust.forEach((m,i)=>m.position.set(6*cos(i*73+t*.08),1+2.8*sin(i*12+t*.22),3*sin(i*23)))
 }
 return {sky,draw}
}
