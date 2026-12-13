import {paintSurface} from './paint.js'
import * as T from 'three'
import {sin,cos,clamp,ease} from './models.js'
import {loader} from './local.js'

// Assets from the local GLB set, in the order used by the cinematic and enemy slots.
export const dex=[16,17,18,10,11,15,13,14,12,717]
const dimensions={10:1.29,11:1.34,12:1.84,13:1.33,14:1.28,15:1.68,16:1.67,17:1.74,18:1.87}
function skeleton(scene){
 const joints=new Map()
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isBone)return
  const parent=o.parent.getWorldQuaternion(new T.Quaternion())
  joints.set(o.name.replace(/^\d+[_ ]*/,''),{o,rest:o.quaternion.clone(),parent,inv:parent.clone().invert()})
 })
 const q=new T.Quaternion(),e=new T.Euler()
 // Authored axes differ between joints. Apply the offset in the rest-pose frame.
 function rot(name,x=0,y=0,z=0){
  const j=joints.get(name)
  if(!j)return
  q.setFromEuler(e.set(x,y,z,'YXZ'))
  j.o.quaternion.copy(j.inv).multiply(q).multiply(j.parent).multiply(j.rest)
 }
 rot.shorten=(name,factor)=>joints.get(name)?.o.scale.setScalar(factor)
 rot.bone=name=>joints.get(name)?.o
 return rot
}
// Both wing variants share a skinned primitive. Keep the body between them
// in the index buffer so a single draw range can select either silhouette.
function wingSwitch(mesh,id){
 const g=mesh.geometry,{skinIndex,skinWeight}=g.attributes
 const names=mesh.skeleton.bones.map(b=>b.name.replace(/^\d+[_ ]*/,''))
 const part=Array.from({length:skinIndex.count},(_,i)=>{
  let k=0
  for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j
  const bone=names[skinIndex.getComponent(i,k)]
  return /^[LR]Feeler[12]$/.test(bone)?0:/^[LR](Arm|ForeArm|Hand)$/.test(bone)?2:1
 })
 const sets=[[],[],[]]
 const indices=g.index.array
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  const key=[part[a],part[b],part[c]]
  sets[key.includes(0)?0:key.includes(2)?2:1].push(a,b,c)
 }
 const [closed,body,open]=sets
 if(!closed.length||!open.length)throw Error('Wing geometry '+id)
 g.setIndex(closed.concat(body,open))
 return flying=>g.setDrawRange(flying?closed.length:0,body.length+(flying?open:closed).length)
}
// Keep the facial mask registered to the original eye UVs.
function worriedEye(original,down){
 const paper=document.createElement('canvas')
 paper.width=512;paper.height=1024
 const c=paper.getContext('2d')
 c.drawImage(original.image,0,0,512,1024)
 c.scale(2,2)
 c.beginPath()
 c.moveTo(17,43);c.quadraticCurveTo(47,34,109,44)
 c.quadraticCurveTo(101,79,77,92)
 c.quadraticCurveTo(42,79,23,65);c.closePath()
 c.fillStyle='#281e22';c.fill()
 c.clip()
 const white=c.createLinearGradient(0,40,0,91)
 white.addColorStop(0,'#c1ada1');white.addColorStop(.38,'#fff8de');white.addColorStop(1,'#e6d9bb')
 function oval(x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,-.18,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 oval(64,61,39,24,white)
 const x=down?46:50,y=down?68:57
 oval(x,y,18,23,'#674631');oval(x,y-2,14,20,'#1c1720')
 oval(x-5,y-10,5,6,'#fffefa');oval(x+7,y+5,2,2,'#fff1c5')
 const map=new T.CanvasTexture(paper)
 map.flipY=false;map.colorSpace=original.colorSpace;map.anisotropy=4
 return map
}
// Lift the inner brow and upper eyelid together, in the mesh's rest frame.
function browMotion(scene){
 const patches=[]
 scene.traverse(m=>{
  if(!m.isMesh||!['Body00','Eye'].includes(m.material.name))return
  const v=m.geometry.attributes.position,points=[]
  for(let i=0;i<v.count;i++){
   const x=Math.abs(v.getX(i)),y=v.getY(i),z=v.getZ(i)
   const w=(1-ease(.009,.048,x))*ease(.223,.241,y)*(1-ease(.25,.275,y))*ease(.088,.121,z)
   const tip=ease(.03,.057,x)*ease(.235,.265,y)*ease(.04,.06,z)
   if(w||tip)points.push([i,y,.018*w-.022*tip])
  }
  if(points.length)patches.push({v,points})
 })
 let previous=0
 return amount=>{
  if(previous===amount)return
  previous=amount
  for(const {v,points} of patches){
   for(const [i,y,lift] of points)v.setY(i,y+lift*amount)
   v.needsUpdate=true
  }
 }
}
function expression(scene,id){
 const materials=new Set()
 scene.traverse(o=>{if(o.isMesh)materials.add(o.material)})
 const eye=[...materials].find(m=>m.name==='Eye'||id===11&&m.name==='Material #59')
 const iris=[...materials].find(m=>/Iris/.test(m.name))
 if(!eye?.map)return ()=>{}
 const brow=id===16?browMotion(scene):null
 const normal=eye.map
 const fear=id===16?[worriedEye(normal,false),worriedEye(normal,true)]:null
 return (t,p)=>{
  const a=(t+id*1.731)%(3.6+.16*(id%5))
  const blink=a<.155||a>2.15&&a<2.27&&sin(.62*t)>.7
  const lids=blink?(a<.036||a>.119&&a<.155?1:2):0
  let frame=0
  // Both eyes share the left UV tile. The right column reverses the eyelid.
  if(id===16)frame=p.face==='pain'?4:p.face==='joy'?6:p.face==='fear'?0:lids===2?4:p.face==='tired'||lids===1?2:0
  // The adult iris is a separate mesh, only aligned to the fully open eye.
  if(id===17||id===18)frame=p.face==='pain'?4:p.face==='joy'?6:blink&&p.face!=='focus'?4:0
  if(id===13)frame=[0,1,4][lids]
  if(id===11)frame=[0,2,4][lids]
  if(fear){
   const worried=p.face==='fear'
   brow(worried?.93+.07*sin(t*12):0)
   eye.map=worried?fear[p.down?1:0]:normal
   if(worried)return 8
  }
  eye.map.offset.set((frame%2)*.5,Math.floor(frame/2)*.25)
  if(iris)iris.visible=frame===0
  return frame
 }
}
function birdPose(rot,id,p,t){
 const {stride=t*18,walk=0,flight=0,tilt=0,look=0,hurt=0,call=0}=p
 const w=walk,f=clamp(flight*1.62),step=sin(stride),baby=id===16
 const {bank=0,kick=0,brace=0,sweep=0,cry=0,glance=0,preen=0,stretch=0}=p
 const {braceFeet=0,knee=0,tailLift=0}=p
 const legFlight=p.idle!==undefined||p.shelter||knee?0:f*(1-braceFeet)
 const lean=-tilt+.09*w+.42*hurt+.035*sin(t*3.8)+.079*w*sin(2*stride)
 rot('Spine1',lean,.095*w*step,.125*w*cos(stride))
 rot('Head',-look*.81-.035*cos(t*3.45)-.08*call-.35*kick+.83*preen,.08*sin(t*1.64)-.2*bank+glance+1.55*preen,-.114*w*cos(stride+.43)-.18*kick+.33*preen)
 rot('LowerBeak',.39*call+.51*cry)
 rot('Jaw',.43*call+.45*cry)
 rot('Tail1',.17+.088*sin(t*3.7)+.19*w*step-.32*f,.13*w*cos(stride))
 rot('Tail2',.074*sin(t*4.5))
 rot('Hair',.08*sin(t*5.8))
 for(const side of ['L','R']){
  const s=side==='L'?1:-1
  const a=s*step*w,lift=Math.max(0,s*cos(stride))*w
  rot(side+'Thigh',-.56*a-.31*braceFeet-.39*knee+.45*legFlight-.38*lift+kick*(s*.56-.76))
  rot(side+'Leg',.12*braceFeet+.73*knee+.57*lift+.63*legFlight-.65*kick)
  rot(side+'Foot',.19*braceFeet-.34*knee+.54*a-.46*lift-.32*legFlight)
  const flap=p.gustFlap??(stretch?(.72+.16*sin(t*6))*stretch:sin(t*(baby?19:13)+s*bank)*(1-brace)),open=1-f
  rot(side+'Feeler1',.064*a+.18*preen,s*.036*w,s*(.026*sin(4*t)+.055*a))
  const droop=clamp(hurt)*(side==='R'?.77:.24)
  rot.shorten(side+'Arm',1-.19*open)
  rot.shorten(side+'ForeArm',1-.24*open)
  rot(side+'Arm',-.42*open,s*(open*.88+.18+brace*.85+.71*(p.thrust||0))-sweep*.75,s*(open*(-.26+.054*sin(t*4.6)+.125*a)+f*(.18+.96*flap)-droop+.42*kick)+.58*sweep)
  if(p.hug){
   const fold=p.hug
   rot(side+'Arm',-.42-.27*fold,s*(1.06-1.54*fold),s*(-.26+.17*fold))
   rot(side+'ForeArm',-.29,s*(.54-.76*fold),s*(-.23+.27*fold))
   rot(side+'Hand',-.44,s*(.24-.32*fold),s*.04)
   continue
  }
  if(p.shelter){
   if(side==='L'){
    rot('LArm',0,-1.35,.16)
    rot('LForeArm',0,-.32,-.31)
    rot('LHand',0,0,-.44)
    continue
   }
   rot('RArm',.05,.82,.11-.16*p.shelter)
   rot('RForeArm',.08,.24,.31*p.shelter)
   rot('RHand',0,.15,.54*p.shelter)
   continue
  }
  rot(side+'ForeArm',-.29*open,s*(open*.54+.49*(p.thrust||0)),s*(-.23*open+.22*f*sin(t*13-.45)))
  rot(side+'Hand',-.44*open,s*.24*open,s*(.04*open+.34*f*cos(t*13)))
  rot(side+'HairA1',-.063*cos(t*5),s*.047*sin(t*4))
 }
}
function silhouette(rot,t,p={}){
 const {reach=0,grip=0,brace=0,sweep=0,kick=0}=p
 const wing=sin(7.4*t)*(1-brace)
 rot('Spine1',.09+.085*cos(7.4*t))
 rot('Neck1',.25+.096*wing)
 rot('Head',.11-.13*wing+.25*reach-.33*kick)
 rot('LowerJaw1',.35*sweep+.18*grip+.42*(p.cry||0))
 rot('Tail1',.15+.23*sin(t*3.83))
 rot('Tail2',.18*sin(t*3.83-.72),.13*cos(t*3.15))
 for(const side of ['L','R']){
  const s=side==='L'?1:-1
  // Clear the captive on the downstroke and let the tips trail the shoulder.
  rot(side+'Arm',.04,s*(.19+.77*brace)+sweep*.65,s*(.26+.35*reach+(.76-.24*reach)*wing)+.63*sweep)
  rot(side+'ForeArm',.08,s*.17,s*(.33-.16*reach)*sin(7.4*t-.82))
  rot(side+'Hand',.0,s*.24,s*.24*sin(7.4*t-1.46))
  rot(side+'Thigh',.24*reach,0,-s*.17*reach)
  rot(side+'Leg',-.31+.46*reach)
  rot(side+'Foot',-.53*reach+.15*grip)
  for(const digit of ['A','B','C']){
   rot(side+'Toe'+digit+'1',-.33*reach+.74*grip)
   rot(side+'Toe'+digit+'2',.61*grip)
  }
 }
}
function bugs(rot,id,t){
 if(id===10||id===13){
  const wave=sin(9*t)
  rot('Hips',1.43+.11*wave)
  rot('Spine1',1.28+.09*wave)
  rot('Spine2',-.65-.11*wave)
  rot('Spine3',-.36+.07*wave)
  rot('Head',(id===10?-.59:-.28)+.074*sin(t*6))
  rot('Tail1',.19-.25*wave)
  rot('Tail2',.26+.18*sin(9*t-.6))
 }
 if(id===12){
  for(let s of [-1,1]){
   const side=s===1?'L':'R'
   rot(side+'FeelerA1',0,s*(.58+.74*sin(t*12)),s*.05)
   rot(side+'FeelerB1',0,s*(.54+.74*sin(t*12-.32)))
   rot(side+'FeelerC1',-.54,0,-s*.42)
  }
 }
}
async function attach(host,id,data){
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const {scene,animations}=await loader.parseAsync(bytes.buffer,'')
 const damage=id===18?{value:0}:null
 const black=new T.MeshBasicMaterial({color:0x080b19,side:T.DoubleSide})
 scene.traverse(m=>{
  if(id===717&&/effect/i.test(m.name))m.visible=false
  if(!m.isMesh)return
  m.frustumCulled=false;m.castShadow=true
  if(id===717){m.material=black;return}
  m.receiveShadow=true
  for(const mat of [m.material].flat()){
   mat.metalness=0;mat.roughness=1;mat.side=T.DoubleSide
   if(mat.map)mat.map.anisotropy=4
   const detail=/Eye|Iris|#59/.test(mat.name)
   // The family keeps the GLB albedo, canopy light and story injuries.
   const insect=id>=10&&id<=15
   const brush=insect&&!detail?({10:4,11:1.2,12:.8,13:4,14:1.4,15:.42})[id]:0
   paintSurface(mat,brush,detail?null:damage,insect)
   if(mat.transparent){mat.depthWrite=false;mat.alphaTest=.06}
  }
 })
 const rot=skeleton(scene)
 const face=expression(scene,id)
 let wings
 if([16,17,18].includes(id))scene.traverse(m=>{
  if(m.isSkinnedMesh&&m.material.name===(id===16?'Body00':'BodyB01'))wings=wingSwitch(m,id)
 })
 if(id===717)silhouette(rot,0)
 else if(id>=16)birdPose(rot,id,{},0)
 else bugs(rot,id,0)
 const mixer=new T.AnimationMixer(scene)
 if(id===15&&animations[0])mixer.clipAction(animations[0]).play()
 const root=new T.Group(),anchor=new T.Group()
 anchor.add(scene);root.add(anchor)
 if(id===11)scene.rotation.x=-1.06
 root.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(root,true)
 const size=box.getSize(new T.Vector3()),origin=box.getCenter(new T.Vector3())
 if(id>=16){origin.x=0;origin.z=0;origin.y=box.min.y}
 if(id===10||id===13)origin.y=box.min.y
 if(id===717)origin.set(0,.55,0)
 const scale=id===717?.249:dimensions[id]/(id>=16||id===11||id===14?size.y:Math.max(size.x,size.y,size.z))
 anchor.scale.setScalar(scale);anchor.position.copy(origin).multiplyScalar(-scale)
 for(const g of host.children)if(!g.userData.keep)g.visible=false
 host.add(root)
 host.userData.dex=id
 host.userData.bone=name=>root.visible?rot.bone(name):null
 host.userData.rig=(dt,dir,yaw,t)=>{
  let p=host.userData.pose||{}
  if(id===16&&p.idle!==undefined){
   const u=p.idle%15.3
   const pulse=(a,b,r)=>ease(a,a+r,u)*(1-ease(b-r,b,u))
   const preen=pulse(8.9,10.86,.49)
   const stretch=pulse(5.21,7.13,.68)
   p={...p,glance:.67*pulse(1,2.38,.42)-.79*pulse(2.46,3.67,.35),
    cry:.42*pulse(3.91,4.32,.14)+.31*pulse(4.45,4.77,.14)+.17*preen*(1+sin(u*17)),
    bank:.096*pulse(1,2.38,.42)-.118*preen,preen,stretch,flight:.56*stretch,
    look:p.look+.26*stretch-.13*preen*sin(15*u),face:preen>.72?'joy':null}
  }
  if(damage)damage.value=p.injury??0
  host.userData.eye=face(p.t??t,p)
  if(wings){
   host.userData.open=p.flight>.12
   wings(host.userData.open)
  }
  if(id===717){
   const now=p.t??t
   silhouette(rot,now,p)
   root.rotation.set(-p.tilt,p.heading??(Math.PI/2-yaw)*dir,(p.bank??.13*sin(now*3.4)),'YXZ')
  }else if(id>=16){
   const now=p.t??t
   birdPose(rot,id,p,now)
   root.rotation.set(0,p.heading??(Math.PI/2-yaw)*dir,p.bank||0,'YXZ')
   root.position.y=p.walk*(.04+.049*cos(p.stride*2))+.012*sin(now*3.56)
  }else{
   bugs(rot,id,t);mixer.update(dt)
   const hanging=id===11||id===14
   root.rotation.y=hanging?(id===11?.97:.42)+.29*sin(t*2.23):dir*(id===12?.59:id===15?.97:1.26)
   root.rotation.z=hanging?.13*sin(1.68*t):.041*cos(t*5.61)
   if(id===10||id===13)root.position.y=-.257+.041*sin(9*t)
  }
 }
}
export async function installParty(hosts,progress){
 const files=PARTY_FILES
 let loaded=0
 await Promise.all(hosts.map(async(host,i)=>{
  await attach(host,dex[i],files[i])
  if(host.userData.dex!==dex[i])throw Error('Modelo incompleto')
  progress(++loaded,hosts.length)
 }))
}
