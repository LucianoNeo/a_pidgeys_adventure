import {paintedTexture} from './assets.js'
import {paintSurface} from './paint.js'
import * as T from "three"
import {clamp,sin,cos} from "./models.js"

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
 paintSurface(mat)
 const platform=new T.Mesh(geo,[turf,mat]);parent.add(platform);platform.scale.x=dir
 platform.receiveShadow=true
 turfPlants(parent,width,clearance)
}
export function turfPlants(parent,width,clearance=0){
 // Clumps of bent grass, sprouts and petals along the lip, behind the footpath.
 const blade=[],inks=[]
 function tri(a,b,c,shade){
  blade.push(...a,...b,...c)
  inks.push(...shade.clone().multiplyScalar(.43).toArray(),...shade.toArray(),...shade.clone().multiplyScalar(.72).toArray())
 }
 const rand=()=>{const f=sin((blade.length+1)*1.123+width*32)*417.364;return f-Math.floor(f)}
 for(let i=0;i<width*48;i++){
  const x=((clearance?(.5+.5*sin(i*73.42)):rand())-.5)*(width*.82),z=i%4?-.64:.58
  if(Math.abs(x)<clearance)continue
  const size=z<0?.12+.19*Math.abs(sin(x*6.71)):.125
  for(let k=-2;k<=2;k++){
   const c=new T.Color(['#7aaa32','#c6ce44','#ebdb5a','#8cab35'][(i+k+4)%4])
   const end=[x+k*.056,size*(.46+rand()),z+.09*sin(i)]
   tri([x-.019,-.073,z],end,[x+.019,-.073,z],c)
   if(k===0&&i%8===0){
    for(let m=0;m<5;m++){
     const a=m*Math.PI*.4,r=.069
     tri(end,[x+r*cos(a),end[1]+r*sin(a),end[2]+.027],[x+r*cos(a+.91),end[1]+r*sin(a+.91),end[2]+.018],new T.Color(i%3?'#fff5ca':'#ff9945'))
    }
   }
  }
 }
 const tuft=new T.BufferGeometry()
 tuft.setAttribute('position',new T.Float32BufferAttribute(blade,3))
 tuft.setAttribute('color',new T.Float32BufferAttribute(inks,3))
 const grass=new T.Mesh(tuft,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 parent.add(grass)
}

