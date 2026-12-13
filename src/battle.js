import * as T from 'three'
import {group,mesh,ease,sin,cos,clamp,canvas,tex} from './models.js'
import {halo} from './forest.js'
import {clash} from './contact.js'

// Fight beats in score time. Actor positions are at the center of the torso.
const chase=[
 [17.65,-1.7,2.54,2.1,3.74],[18.12,-3.28,4.85,3.8,6.8],
 [18.37,-3.06,5.04,3.04,6.74],[18.57,-.76,5.92,.78,6.07],
 [18.67,-.73,5.97,.79,6.07],[18.95,-1.1,6.38,3.8,7.34],
 [19.45,-2.56,5.87,3.24,7.18],[20.94,-2.94,5.32,2.77,7.36],
 [21.39,-2.94,5.32,2.96,7.51],[21.55,-3.28,5.02,3.06,7.58],
 [22.04,-3.56,4.37,2.9,7.32],[22.46,-3.21,3.93,2.31,6.42],
 [22.91,-2.61,2.92,1.17,4.97],[23.36,-2.02,1.056,-.76,3.66]
]
const lens=[
 [17.65,-.35,2.7,5.61,-.04,-.06],[18.1,0,5.66,6.33,.082,.13],
 [18.57,0,6,4.78,.11,.01],[19.35,.31,6.44,6.12,-.08,.04],
 [19.48,2.77,7.27,3.63,-.06,.05],[20.84,2.48,7.42,3.19,.02,.11],
 [20.84,-.18,6.28,6.85,-.06,.03],[21.98,-.35,5.85,7.09,-.035,.02],
 [22.46,-1.42,4.26,6.43,.02,0],[22.91,-1.94,2.95,5.86,-.06,0],
 [23.36,-1.24,1.39,4.7,-.041,0]
]
const contacts=[18.57]
function stroke(parent,color){
 const geometry=new T.PlaneGeometry(1,1,1,16)
 return mesh(parent,geometry,new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
}
function streakTexture(){
 return tex(canvas(1536,896,(c,w,h)=>{
  c.translate(w/2,h/2)
  for(let i=0;i<275;i++){
   c.rotate(2.4);const a=232+190*Math.abs(sin(19.7*i)),b=2+i%7
   c.fillStyle=i%3?'#e4faff88':'#0f133fc4'
   c.beginPath();c.moveTo(a,0);c.lineTo(1000,b);c.lineTo(1000,-b);c.fill()
  }
 }))
}
export function createBattle(parent,track){
 const space=group(parent)
 const rays=mesh(space,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:streakTexture(),transparent:true,depthTest:false,depthWrite:false}))
 rays.renderOrder=5
 const tail=[0xffad28,0xae58ff].map(color=>{
  const aura=halo(space,color,0,0,-1.27,1,1)
  const strips=[stroke(space,color),stroke(space,0xfff7d6),stroke(space,color)]
  const points=new Float32Array(54*3)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(points,3))
  const sparks=new T.Line(geometry,new T.LineBasicMaterial({color,transparent:true,depthWrite:false}))
  sparks.frustumCulled=false;space.add(sparks)
  return {aura,strips,sparks}
 })
 const burst=group(space)
 const light=halo(burst,0xffed96,0,0,.05,2.72,2.72)
 const ring=mesh(burst,new T.RingGeometry(.943,1,60),new T.MeshBasicMaterial({color:0xfff9db,transparent:true,depthWrite:false,side:T.DoubleSide}))
 const flares=Array.from({length:26},(_,i)=>{
  const geo=new T.BufferGeometry()
  const len=.75+1.65*Math.abs(sin(i*1.4))
  geo.setAttribute('position',new T.Float32BufferAttribute([0,-.014,0,len,0,0,.18,.058,0],3))
  return mesh(burst,geo,new T.MeshBasicMaterial({color:i%3?0xffef94:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false}))
 })
 const source=halo(space,0xc886ff,0,0,.89,1,1)
 const core=halo(space,0xffffff,0,0,.95,1,1)
 const beam=[0x7326ff,0xcb8dff,0xfffaff].map((color,i)=>{
  const m=mesh(space,new T.CylinderGeometry(1,.74,1,24),new T.MeshBasicMaterial({
   color,transparent:true,opacity:[.31,.56,1][i],depthWrite:false,blending:T.AdditiveBlending
  }))
  m.renderOrder=2+i
  return m
 })
 function draw(t,pa,shadow){
  space.visible=true
  const [cx,cy,h,roll,yaw]=track(t,lens)
  const at=contacts.filter(s=>s<=t).at(-1)??0
  const final=t>=21.39,delta=final?t-21.39:t-at
  const punch=1-ease(.038,final?.45:.24,delta)
  const charge=ease(19.12,21.14,t)*(1-ease(21.76,22.19,t))
  const dash=Math.max(...contacts.map(a=>ease(a-.34,a-.07,t)*(1-ease(a,a+.23,t))))
  const beat=contacts.reduce((a,b)=>Math.abs(t-a)<Math.abs(t-b)?a:b)
  const index=contacts.indexOf(beat),age=t-beat
  const attack=index%2?1:-1
  const wind=ease(-.37,-.14,age)*(1-ease(-.14,.04,age))
  const sweep=ease(-.15,0,age)*(1-ease(.06,.22,age))
  const recoil=ease(.014,.095,age)*(1-ease(.105,.27,age))
  // Draw back, accelerate, hold contact for a beat, then release.
  const slow=t-.092*wind-.057*ease(0,.06,age)*(1-ease(.06,.22,age))
  const [x,y,u,v]=track(slow,chase)
  const hit=ease(21.36,21.5,t)
  const power=ease(21.14,21.24,t)*(1-ease(21.92,22.16,t))
  const reach=ease(21.14,21.39,t)
  const sx=u-.83,sy=v-.17,dx=x-sx,dy=y-sy
  source.position.set(sx,sy,.89);core.position.set(sx,sy,.95)
  source.scale.setScalar(charge*(2.7+.16*sin(52*t)))
  core.scale.setScalar(charge*1.23)
  beam.forEach((m,i)=>{
   m.visible=power>0
   m.position.set(sx+dx*reach*.5,sy+dy*reach*.5,.82)
   m.rotation.z=Math.atan2(dy,dx)-Math.PI/2
   const radius=[.52,.32,.16][i]*power*(1+.07*sin(t*78))
   m.scale.set(radius,Math.hypot(dx,dy)*reach,radius)
  })
  pa.root.position.set(x,y-1.03,.13);pa.root.visible=true
  pa.pose(slow,1,1-.94*ease(21.49,22.93,t),0,.13-.47*dash+.72*hit+.23*wind,.175*charge,0,.35+.29*charge)
  Object.assign(pa.root.userData.pose,{bank:attack*(.49*wind-.54*sweep)+.46*hit,
   kick:hit,face:hit>.23?'pain':'focus',brace:.78*wind,sweep:attack<0?sweep:0,cry:hit+.62*charge})
  shadow.root.position.set(u,v-.74,-.09)
  shadow.pose(slow,-1,1,0,.1-.34*dash+.48*(recoil-hit),-.16,0,.33)
  Object.assign(shadow.root.userData.pose,{bank:-attack*(.31*wind-.52*sweep),kick:recoil,brace:.69*wind,sweep:attack>0?sweep:0})
  tail.forEach(({aura,strips,sparks},side)=>{
   const ox=side?u:x,oy=side?v:y
   const energy=(.29+.16*dash)*(1-hit)+(side?.53*charge:0)
   aura.position.set(ox,oy,-1.15);aura.scale.set(4.5*energy,5.2*energy,1)
   aura.material.opacity=energy
   const position=sparks.geometry.attributes.position
   for(let i=0;i<position.count;i++){
    const a=6.283*i/(position.count-1)
    const r=1.15+.096*sin(a*13+Math.floor(28*t))+.14*sin(21*a+41*t)
    position.setXYZ(i,ox+r*cos(a),oy+r*1.09*sin(a),-.37+.32*cos(a))
   }
   position.needsUpdate=true;sparks.material.opacity=side?.89*charge:0
   strips.forEach((m,k)=>{
    const pos=m.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
     const q=Math.floor(i/2)/16,a=track(slow-.19*q,chase)
     const w=(i%2?1:-1)*(1-q)*(k===1?.055:.137)
     pos.setXYZ(i,a[side*2],a[side*2+1]+(k-1)*.217+w+.076*sin(7*q+t*35),-.63)
    }
    m.frustumCulled=false;pos.needsUpdate=true;m.material.opacity=(.48+.42*dash)*(1-ease(19,19.5,t))
   })
  })
  rays.position.set(cx,cy,1.4);rays.scale.set(h*1.57,h*.91,1)
  rays.rotation.z=.032*Math.floor(t*20)
  rays.material.opacity=dash*.69+charge*.23
  burst.visible=punch>0
  if(burst.visible){
   const [a,b,c,d]=track(at,chase)
   burst.position.set(final?x:(a+c)/2,final?y:(b+d)/2,1.34)
   ring.scale.setScalar(.33+delta*(final?11.6:14));ring.material.opacity=punch
   ring.rotation.y=final?.94:.37
   light.material.opacity=punch*.76;light.scale.setScalar(final?1.48:.91)
   flares.forEach((m,i)=>{
    const theta=i*2.4,r=.08+delta*(i%3+1)*2.12
    m.position.set(r*cos(theta),r*sin(theta),.09);m.rotation.z=theta
    m.scale.x=(.28+punch*.71)*(final?1.07:.48);m.material.opacity=punch*.76
   })
  }
  return {cx:cx+punch*.068*sin(t*78),cy:cy+.093*punch*cos(t*92),h,roll,yaw,cold:.86-.52*punch}
 }
 return {draw,contact:(t,pa,foe)=>t>19?{beam:t>=21.14&&t<22.16,hit:t>=21.39}:clash(t,pa,foe,contacts,burst),clear(){space.visible=false}}
}
