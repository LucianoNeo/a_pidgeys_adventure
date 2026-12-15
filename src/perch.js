import {paintedTexture} from './assets.js'
import {paintSurface,paintTerrain} from './paint.js'
import * as T from "three"
import {clamp,sin,cos,canvas,tex} from "./models.js"

import soilImage from '../arte/solo.png'
export const soil=paintedTexture(soilImage)
soil.colorSpace=T.SRGBColorSpace
soil.wrapS=soil.wrapT=T.RepeatWrapping
soil.anisotropy=8

// The visible grain runs around the circumference of the limb. The broad crown
// samples the moss strip, with the hanging ivy continuing past the bark.
export function perch(parent,map,width,dir,clearance=0){
 const cols=84, rows=46
 const geo=new T.PlaneGeometry(1,1,cols,rows)
 const {position:v,uv}=geo.attributes
 const colors=[]
 const H=clamp(width/3,1.7,2.6)
 for(let i=0;i<v.count;i++){
  const u=uv.getX(i),j=Math.floor(i/(cols+1))
  const x=width*(u-.5),end=clamp(.18+Math.min(u,1-u)*9.3)
  const radius=(.76+u*.33+.053*sin(u*19))*end
  const tilt=clamp((u-.72)/.28)
  let y,z,s,t,light
  if(j<=18){
   const q=j/18
   z=(-1.06+q*1.88)*radius
   y=-.085*Math.pow(Math.abs(2*q-1),5)+.016*sin(29*u+4*q)+.012*sin(17*u-9*q)
   y+=.041*sin(34*u)*(1-q)**3
   s=x/3.45+.5;t=.5-z/3.45
   light=.82+.14*sin(18*u+2*q)+.075*cos(4*q)
  }else{
   const q=(j-19)/27
   t=.55*(1-q);s=u
   z=(.82+.14*sin(clamp(4*q)*Math.PI)-.74*q*q)*radius
   y=-.085-H*(.51*q+.063*tilt*q)*(.23+.77*end)
   light=.85-.25*q
  }
  if(j===19)y=v.getY(i-cols-1)+.19*(1-end)
  colors.push(light,light,light)
  v.setXYZ(i,x,y-.19*(1-end),z);uv.setXY(i,s,t)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.28})
 const turf=new T.MeshLambertMaterial({map:soil,vertexColors:true,side:T.DoubleSide})
 geo.clearGroups()
 geo.addGroup(0,cols*18*6,0)
 geo.addGroup(cols*19*6,cols*27*6,1)
 paintTerrain(mat,.32)
 paintTerrain(turf,.28,true)
 const platform=new T.Mesh(geo,[turf,mat]);parent.add(platform);platform.scale.x=dir
 platform.receiveShadow=true
 turfPlants(parent,width,clearance)
}
const grassArt=tex(canvas(128,160,c=>{
 c.clearRect(0,0,128,160)
 const g=c.createLinearGradient(0,18,0,150)
 g.addColorStop(0,'#dce883');g.addColorStop(.26,'#99c765');g.addColorStop(.7,'#519467');g.addColorStop(1,'#255855')
 c.beginPath();c.moveTo(64,151);c.bezierCurveTo(50,116,48,81,65,14);c.bezierCurveTo(66,74,86,112,64,151);c.closePath();c.fillStyle=g;c.fill()
 c.save();c.clip()
 for(let i=0;i<110;i++){
  const x=40+(i*47%49),y=25+(i*31%122)
  c.strokeStyle=i%3?'#e7dc8b23':'#294f3829';c.lineWidth=.5+(i%4)*.34
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(64+(x-64)*.22,y+7,64+(x-64)*.45,Math.min(153,y+19));c.stroke()
 }
 c.strokeStyle='#f2df8b88';c.lineWidth=1.2;c.beginPath();c.moveTo(64,146);c.quadraticCurveTo(59,83,65,27);c.stroke()
 c.restore()
}))
const bloomArt=tex(canvas(128,128,c=>{
 c.clearRect(0,0,128,128)
 const petals=['#fff4d0','#f8e9bf','#f4d8ad','#fff7de','#f4e3bb']
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5-.5,x=64+25*Math.cos(a),y=64+25*Math.sin(a)
  c.save();c.translate(x,y);c.rotate(a+Math.PI/2)
  const g=c.createRadialGradient(-3,-12,2,0,0,24)
  g.addColorStop(0,'#fffdf0');g.addColorStop(.48,petals[i]);g.addColorStop(1,'#d6b97f')
  c.beginPath();c.ellipse(0,-10,12,19,.03,0,Math.PI*2);c.fillStyle=g;c.fill()
  c.strokeStyle='#fff9e360';c.lineWidth=1;c.beginPath();c.moveTo(0,-24);c.quadraticCurveTo(2,-12,0,-3);c.stroke()
  c.restore()
 }
 const center=c.createRadialGradient(60,59,1,64,64,12)
 center.addColorStop(0,'#f8df89');center.addColorStop(.7,'#d99b43');center.addColorStop(1,'#986543')
 c.beginPath();c.arc(64,64,10,0,Math.PI*2);c.fillStyle=center;c.fill()
 for(let i=0;i<18;i++){
  const a=i*2.4,r=3+(i*13%7)
  c.fillStyle=i%2?'#fff0b7':'#9d683a';c.globalAlpha=.42
  c.beginPath();c.arc(64+r*Math.cos(a),64+r*Math.sin(a),.8+(i%3)*.25,0,Math.PI*2);c.fill()
 }
 c.globalAlpha=1
}))
const grassMat=new T.MeshLambertMaterial({map:grassArt,vertexColors:true,transparent:true,alphaTest:.035,side:T.DoubleSide})
const bloomMat=new T.MeshLambertMaterial({map:bloomArt,vertexColors:true,transparent:true,alphaTest:.025,side:T.DoubleSide,depthWrite:false})
paintSurface(grassMat,.72)
paintSurface(bloomMat,.2)
function turfPlants(parent,width,clearance=0){
 let seed=Math.round((width+clearance)*8173)+91
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const positions=[],uvs=[],colors=[],indices=[]
 const flowers=[],flowerUv=[],flowerColor=[],flowerIndices=[]
 const addBlade=(x,y,z,h,w,lean,tint)=>{
  const base=positions.length/3,rows=6
  for(let j=0;j<=rows;j++){
   const v=j/rows,shape=Math.pow(Math.sin(Math.PI*(.055+.945*v)),.72),cx=x+lean*v,cz=z+.035*Math.sin(v*Math.PI)
   for(let side=0;side<2;side++){
    const u=side,px=cx+(u-.5)*w*shape,py=y+h*v
    positions.push(px,py,cz);uvs.push(u,v)
    const shade=(1-.20*v)*(tint||1);colors.push(shade,shade*1.08,shade*1.18)
   }
  }
  for(let j=0;j<rows;j++){
   const a=base+j*2,b=a+2
   indices.push(a,a+1,b,a+1,b+1,b)
  }
 }
 const bladeCount=Math.max(12,Math.round(width*8))
 for(let i=0;i<bladeCount;i++){
  const x=(rand()-.5)*width*.82,z=i%3===0?.52:-.48
  if(clearance&&Math.abs(x)<clearance*.45)continue
  const cluster=2+(i%4===0?1:0)
  for(let k=0;k<cluster;k++){
   const sign=k%2?1:-1,spread=(rand()-.5)*.17
   addBlade(x+spread,-.075,z+(rand()-.5)*.14,.17+rand()*.23,.048+rand()*.045,
    sign*(.055+rand()*.11),.78+rand()*.29)
  }
 }
 const flowerCount=Math.max(2,Math.round(width*1.45))
 for(let i=0;i<flowerCount;i++){
  const x=(rand()-.5)*width*.76
  if(clearance&&Math.abs(x)<clearance*.48)continue
  const y=-.025+rand()*.025,z=.59+(rand()-.5)*.08,s=.105+rand()*.07
  const base=flowers.length/3
  flowers.push(x-s,y,z, x+s,y,z, x+s,y+2*s,z, x-s,y+2*s,z)
  flowerUv.push(0,0,1,0,1,1,0,1)
  const shade=.88+rand()*.15
  for(let j=0;j<4;j++)flowerColor.push(shade,shade*.97,shade*.87)
  flowerIndices.push(base,base+1,base+2,base,base+2,base+3)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const grass=new T.Mesh(geometry,grassMat);grass.frustumCulled=false;parent.add(grass)
 const petalGeometry=new T.BufferGeometry()
 petalGeometry.setAttribute('position',new T.Float32BufferAttribute(flowers,3))
 petalGeometry.setAttribute('uv',new T.Float32BufferAttribute(flowerUv,2))
 petalGeometry.setAttribute('color',new T.Float32BufferAttribute(flowerColor,3))
 petalGeometry.setIndex(flowerIndices);petalGeometry.computeVertexNormals()
 const blooms=new T.Mesh(petalGeometry,bloomMat);blooms.frustumCulled=false;parent.add(blooms)
 return {grass,blooms}
}

