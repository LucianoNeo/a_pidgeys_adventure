import {paintedTexture} from './assets.js'
import * as T from 'three'
import {mesh,group,canvas,tex,oval,strand,sin,cos} from './models.js'
import foliage from '../arte/folhagem.png'
import nest from '../arte/ninho.png'
import timber from '../arte/madeira.png'
function art(url){
 const t=paintedTexture(url);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
const atlas=art(foliage),bowl=art(nest),wood=art(timber)
const materials=new Map()
function pigment(map){
 if(!materials.has(map))materials.set(map,new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.38}))
 return materials.get(map)
}
function card(parent,map,w,h,x,y,z,u,v,du,dv,bend=0){
 const geo=new T.PlaneGeometry(w,h,10,5),{uv,position}=geo.attributes
 for(let j=0;j<uv.count;j++){
  const a=uv.getX(j),b=uv.getY(j)
  position.setZ(j,bend*(sin(Math.PI*a)+.25*sin(6*b)))
  uv.setXY(j,u+a*du,v+b*dv)
 }
 return mesh(parent,geo,pigment(map),x,y,z)
}
export function leaf(parent,i,w=.36){
 const autumn=i%3!==0
 const m=card(parent,atlas,w,w*(autumn?1:.77),0,0,0,autumn?.527:.016,.518,autumn?.455:.48,.466,w*.083)
 m.material=leafMats[i%leafMats.length]
 return m
}
const leafMats=[0xfaffce,0xffda9a,0xffb995,0xd8f1bb,0xffecbb,0xffde9a].map(color=>{
 const mat=pigment(atlas).clone();mat.color.set(color);return mat
})
export function sprig(p,x,y,z,w,flip=1){
 const m=card(p,atlas,w,w*.68,x,y,z,.013,.11,.475,.31,w*.073)
 m.scale.x=flip
 return m
}
export function mossTuft(p,x,y,z,w){
 return card(p,atlas,w,w*.58,x,y,z,.495,.11,.50,.302,w*.053)
}
export function paintedNest(parent){
 const n=group(parent)
 // One sheet follows the outer wall, rolled rim, hollow and far wall.
 const geo=new T.PlaneGeometry(1,1,96,72)
 const {position,uv}=geo.attributes
 const profile=new T.CatmullRomCurve3([
  [0,-.055,.82],[.16,.095,.86],[.31,.244,.73],[.38,.195,.55],
  [.50,.067,.16],[.59,.116,-.19],[.72,.36,-.43],[1,.72,-.54]
 ].map(([v,y,z])=>new T.Vector3(v,y,z)))
 for(let i=0;i<position.count;i++){
  const x=2*uv.getX(i)-1,t=uv.getY(i)
  const q=profile.getPoint(t)
  const side=x*x,lip=Math.exp(-((q.x-.32)**2)/.009)
  const weave=.014*sin(35*x+9*t)+.009*cos(53*x-3*t)
  position.setXYZ(i,1.42*x,q.y+.22*side*sin(Math.PI*t)+weave,q.z*(1-.76*side))
  uv.setY(i,q.x+lip*(.19*side+weave))
 }
 geo.computeVertexNormals()
 mesh(n,geo,pigment(bowl))
 return n
}
export function barricade(p,i){
 const g=group(p)
 const h=[3.87,3.1,4.04,3.4,2.4][i]
 const branch=card(g,wood,h*.88,h,0,h*.45,0,0,0,1,1,.075)
 branch.scale.x=i%2?-1:1
 branch.castShadow=true
 const foliage=sprig(g,i%2?-.41:.42,h*.69,.11,1.24,i%2?-1:1)
 foliage.rotation.z=i%2?.38:-.36
 return g
}
export function orchardFruit(p){
 const skin=tex(canvas(384,192,(c,w,h)=>{
  const color=c.createLinearGradient(0,0,0,h)
  ;['#8e3030','#ffb744','#ee4930','#be2129','#761936'].forEach((s,i)=>color.addColorStop(i/4,s))
  c.fillStyle=color;c.fillRect(0,0,w,h)
  for(let i=0;i<2300;i++){
   c.fillStyle=i%2?'#ffe59622':'#751c4022'
   c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,.6+Math.random()*2,Math.random()*8,.24,0,7);c.fill()
  }
 }))
 const shape=new T.SphereGeometry(.16,40,24),v=shape.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i),r=Math.hypot(x,z)
  const f=1+.96*y+.047*cos(5*Math.atan2(z,x))
  v.setXYZ(i,x*f,y*(1-.33*Math.exp(-r*r*240)),z*f)
 }
 shape.computeVertexNormals()
 mesh(p,shape,new T.MeshLambertMaterial({map:skin}))
 strand(p,0x573321,[[0,.095,0],[.01,.17,0],[-.026,.24,0]],.012)
 const m=leaf(p,0,.23);m.position.set(.084,.207,.02);m.rotation.z=.34
 const l=leaf(p,3,.18);l.position.set(-.056,.188,-.04);l.rotation.z=2.73
}
