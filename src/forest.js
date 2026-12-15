import {paintedTexture} from './assets.js'
import {leaf,paintedNest as nest,sprig,mossTuft} from './botany.js'
import creek from '../arte/riacho.png'
import {crossing} from './creek.js'
import {player as hero,crown,bank,fragile,fork,bankSupports} from './logic.js'
import {paintTerrain,sunbeams} from './paint.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {group,mesh,oval,paint,strand,canvas,tex,sin,cos,PI,clamp} from './models.js'
import forest from '../arte/mata.png'
import log from '../arte/galho.png'
import vine from '../arte/folhas.png'
import barkArt from '../arte/casca.png'
import trunk from '../arte/tronco.png'
import {perch} from './perch.js'

const loader=new T.TextureLoader()
let seed=81371
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const basic=(opts)=>new T.MeshBasicMaterial(opts)
function plane(p,mat,x,y,z,w,h){
 const m=mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z);return m
}
const blur=tex(canvas(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.28,'#ffffff9f');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(0,0,128,128)
}))
export function halo(p,color,x,y,z,w,h,opacity=1){
 return plane(p,basic({map:blur,transparent:true,opacity,depthWrite:false,color}),x,y,z,w,h)
}
const bark=tex(canvas(1024,512,(c,w,h)=>{
 c.fillStyle='#625241';c.fillRect(0,0,w,h)
 for(let i=0;i<5100;i++){
  const x=random()*w,y=random()*h
  c.strokeStyle=['#11243742','#efa46045','#12384947','#ffe69938','#73a15840'][i%5]
  c.lineWidth=.8+random()*random()*12;c.beginPath();c.moveTo(x,y)
  c.bezierCurveTo(x+20,y+8,x+55,y+6,x+random()*180,y+6+10*sin(x*.05+y*.01));c.stroke()
 }
}))
bark.wrapS=bark.wrapT=T.RepeatWrapping
function limb(p,coords,r1,r2,material){
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v))),36,1,16)
 const v=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv
 for(let i=0;i<v.count;i++){
  const r=T.MathUtils.lerp(r1,r2,uv.getX(i))*(1+.053*cos(uv.getY(i)*PI*10+uv.getX(i)*8))
  if(material.map?.userData.vertical){
   const u=uv.getX(i),vAround=uv.getY(i)
   uv.setXY(i,vAround,u*geo.parameters.path.getLength()/(r1>1?7.8:3.2))
  }
  v.setXYZ(i,v.getX(i)+n.getX(i)*(r-1),v.getY(i)+n.getY(i)*(r-1),v.getZ(i)+n.getZ(i)*(r-1))
 }
 geo.computeVertexNormals();return mesh(p,geo,material)
}
function branch(parent,texture,x,y,width,dir,depth=.48){
 // The broad front face wraps back around the crown and base of the wood.
 const geo=new T.PlaneGeometry(width,width/3,64,24),v=geo.attributes.position
 for(let i=0;i<v.count;i++){
  const u=geo.attributes.uv.getX(i),h=geo.attributes.uv.getY(i)
  const r=(h-.46)*6.2
  v.setXYZ(i,v.getX(i),v.getY(i)-width*.014-width*.045*Math.max(0,(u-.74)/.26),
    depth*(.8*Math.sqrt(Math.max(0,1-r*r))-.5+.06*sin(u*28)))
 }
 geo.computeVertexNormals()
 const m=mesh(parent,geo,basic({map:texture,alphaTest:.34,side:T.DoubleSide}),x,y,-.08)
 m.scale.x=dir;return m
}
export function feather(p,rose){
 const g=group(p)
 halo(g,rose?'#ffa77e':'#ffd450',0,0,-.2,2,2,.68)
 const colors=rose?['#ff5967','#b62956']:['#fff790','#ffa00d']
 const f=group(g);f.rotation.z=-.64
 oval(f,'#fffbea',0,-.045,0,.019,.392,.025)
 for(let s of [-1,1]){
  for(let i=0;i<7;i++){
   const r=.055+.054*sin(i*.51)
   if(i===2&&s===1)continue
   oval(f,colors[s===1?0:1],s*r*.64,-.19+i*.077,0,.053,r*1.51,.019,-s*.62)
  }
 }
 oval(f,colors[0],0,.28,0,.061,.12,.022)
 if(rose){
  halo(f,0x46eaff,0,.32,.04,.44,.44,.52)
  const powder=basic({color:0x33baff}),glints=basic({color:0xbdfaff})
  for(let i=0;i<22;i++){
   const u=i/22
   oval(f,i%3?powder:glints,.045*sin(2.39*i),.225+.16*u,.054,.011+.012*u,.017,.011)
  }
 }
 return g
}
export async function createForest(scene,platforms,baby){
 const [bg,branchMap,leaves,tree,shore]=await Promise.all([forest,log,vine,trunk,creek].map(async url=>{
  const m=await loader.loadAsync(url);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
 }))
 const level=group(scene),menu=group(scene)
 const rays=sunbeams(scene)
 const hemi=new T.HemisphereLight(0xfff2d2,0x9db5bf,1.68)
 const sun=new T.DirectionalLight(0xffebbe,3.08)
 const dusk=new T.Color(0xa1ccff),shade=new T.Color(0x9bb4dc)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-8.5,right:8.5,top:6.5,bottom:-6.5,near:.4,far:25})
 sun.shadow.normalBias=.012;sun.shadow.bias=-.0003;sun.shadow.radius=2
 scene.add(hemi,sun,sun.target)
 const rear=group(scene),mid=group(level),front=group(level)
 sun.shadow.camera.updateProjectionMatrix()
 const backdrop=basic({map:bg})
 for(let j=-1;j<4;j++){
  const panel=plane(rear,backdrop,j*20.28,0,-18,20.3,11.42)
  if(j%2)panel.scale.x=-1
 }
 function bush(p,x,y,z,w,flip=1,tint=0xffffff){
  const f=plane(p,basic({map:leaves,alphaTest:.28,color:tint,side:T.DoubleSide}),x,y,z,w,w*2/3)
  f.scale.x=flip;return f
 }
 const barkMat=new T.MeshLambertMaterial({map:bark,color:0xb5d6d3})
 paintTerrain(barkMat,.32)
 const high=group(level,-5,9,0)
 const cradle=group(high,-.42,0,0)
 cradle.scale.z=2.85
 perch(cradle,branchMap,7.35,-1,1.56)
 nest(high)
 limb(high,[[-5,-16,-3],[-4,-6,-2],[-3.6,-1.6,-1],[-2.6,-.48,-.6],[-1,-.17,-.3]],.88,.15,barkMat)
 bush(high,-2.57,-.07,-.83,1,1)
 // Keep the long boughs physically connected to the trees on both sides
 // of the ravine, including the smaller landing at the fork.
 const rind=paintedTexture(barkArt)
 rind.colorSpace=T.SRGBColorSpace
 rind.wrapS=rind.wrapT=T.RepeatWrapping
 rind.anisotropy=8
 rind.userData.vertical=true
 const ravine=new T.MeshLambertMaterial({map:rind,color:0x86bab4})
 const bough=new T.MeshLambertMaterial({map:rind,color:0xd8dbba})
 paintTerrain(ravine,.24)
 paintTerrain(bough,.32)
 const support=(x,tip)=>{
  const trunkX=x<81?72:x>88?96:84
  const root=trunkX-x
  const joint=Math.abs(root)<2?root*.5:tip*.76
  return [[root,-2.54,-5.7],[root*.77+joint*.23,-1.99,-4.24],
   [root*.29+joint*.71,-1.23,-2.43],[joint,-.76,-1.04],[joint*.74,-.43,-.24],[0,-.29,0]]
 }
 for(const x of [72,84,96]){
  limb(level,[[x,-42,-5.7],[x+.36,-32,-5.7],[x-.21,-19,-5.7],[x+.33,-8,-5.7],[x,-2,-5.7],[x-1.3,7,-5.7],[x+1.2,20,-5.7]],1.82,.84,ravine)
  for(let k=0;k<11;k++){
   const phase=k*4.7+x,side=sin(phase)>0?1:-1
   const y=.4-k*3.67+.81*cos(phase)
   const width=2.25+.64*sin(phase*3)
   const tuft=bush(level,x+side*1.14,y,-4.17,width,side,0xb0c999)
   // Nest the flat base in the trunk, leaving only the fronds outside.
   tuft.rotation.z=-side*1.32
   mossTuft(level,x+side*.82,y-.35,-3.92,width*.83).rotation.z=-side*.94
  }
 }
 for(let i=0;i<platforms.length;i++){
  const a=platforms[i],dir=i%2?1:-1,x=a.x,y=a.y
  const l=group(level,x,y,0)
  a.node=l
  if(i>=bank)continue
  const width=a.w+.51
  perch(l,branchMap,width,dir)
  const tip=width*.39*dir
  const descent=i>=crown-1
  if(descent){
   limb(l,support(x,tip),.58,.16,bough)
  }else limb(l,[[tip+dir*1.1,-10,-2.5],[tip+dir*.9,-3.1,-1.75],[tip+dir*.53,-1.22,-.9],[tip,-.39,-.64],[tip*.52,-.19,-.41]],.73,.128,barkMat)
  const base=limb(l,[[-tip*1.04,-.36,-.08],[0,-.49,-.08],[tip*.72,-.53,-.16],[tip*(descent?.87:.97),descent?-.49:-.61,-.48]],.232,descent?.26:.468,descent?bough:barkMat)
  base.receiveShadow=true
  bush(l,tip+dir*.18,-.075,-.81,1.32+random()*.4,dir)
  if(i<crown)bush(l,tip+dir*.85,-1.8,-.89,2.29,-dir,0xc6cba6)
  if(i>0 && i%2===0)bush(l,-tip*.56,-.11,-.7,1,-dir)
 
  for(const side of [-1,1]){
   const sx=side*(width*.39)
   limb(l,[[sx,-.32,.12],[sx+side*.2,-.23,.18],[sx+side*.39,.01,-.08],[sx+side*.56,.125,-.28]],.084,.017,barkMat)
   sprig(l,sx+side*.5,.14,-.21,.72,side)
  }
  if(a===fragile){
   for(let j=-1;j<=1;j++)strand(l,'#402527',[[j*.68,.04,.12],[j*.68+.15,-.21,.43],[j*.68-.1,-.56,.46]],.036)
  }
 }
 const forkNode=group(level,fork.x,fork.y,0)
 perch(forkNode,branchMap,fork.w+.51,1)
 limb(forkNode,support(fork.x,1.4),.64,.16,bough)
 for(let j=0;j<5;j++){
  const trail=platforms.at(-1).node
  const x=4.27+1.67*j+.63*sin(4*j)
  limb(trail,[[x+1.1,-.3,-2-j],[x+.62*sin(j*7),1.85,-2-j],[x+1.66*cos(9*j),6,-2-j],[x-1,14,-2-j]],.64,.35,barkMat)
  bush(trail,x,.46+.37*cos(j*4),-1.78-j,3.24,j%2?-1:1)
  for(let b=0;b<4;b++)sprig(trail,x+.25*cos(b*4),1.2+b*.92,-1.56-j,2.16,b%2?1:-1)
  bush(trail,x,5.47+.64*sin(3.7*j),-1.42-j,5.7,j%2?1:-1)
 }
 const animateCreek=crossing(level,barkMat,feather,shore,nest,halo)
 // Extend the river painting past the camera frustum during wide shots.
 const riverArt=shore.clone()
 riverArt.wrapS=riverArt.wrapT=T.MirroredRepeatWrapping
 riverArt.repeat.set(2,2);riverArt.offset.set(-.5,-.5)
 riverArt.needsUpdate=true
 const panorama=plane(level,basic({map:riverArt,transparent:true,depthWrite:false}),0,0,-12,60,30)
 panorama.renderOrder=-5
 const cascadeTime={value:0}
 panorama.material.onBeforeCompile=shader=>{
  shader.uniforms.cascadeTime=cascadeTime
  shader.fragmentShader=`
   uniform float cascadeTime;
   float wetHash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
   }
   float wetNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(wetHash(i),wetHash(i+vec2(1,0)),f.x),
      mix(wetHash(i+vec2(0,1)),wetHash(i+1.),f.x),f.y);
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   // Work in the painting's coordinates so the streams stay fixed during camera travel.
   vec2 art=1.-abs(mod(vMapUv,2.)-1.);
   vec2 p=vec2(art.x,1.-art.y)*vec2(900.,450.);
   if(p.x>64.&&p.x<239.&&p.y>124.&&p.y<291.){
    vec3 base=diffuseColor.rgb;
    float waterMask=smoothstep(.014,.085,base.b-base.r)*smoothstep(.09,.29,base.b);
    float lip=p.y<186.?131.:p.y<207.?187.:p.y<233.?208.:235.;
    float floorY=p.y<186.?182.:p.y<207.?204.:p.y<233.?230.:280.;
    float depth=clamp((p.y-lip)/(floorY-lip),0.,1.);
    float width=p.y<186.?26.:p.y<207.?24.:p.y<233.?29.:44.;
    float center=p.y<186.?94.:p.y<207.?120.:p.y<233.?145.:181.;
    float mask=(1.-smoothstep(width-2.,width+7.,abs(p.x-center)))*smoothstep(124.,133.,p.y)*(1.-smoothstep(282.,290.,p.y));
    float t=cascadeTime;
    // Accelerating ribbons with independent fine filaments and aerated pools.
    float lane=p.x-7.*depth+2.*depth*depth;
    float run=sqrt(depth+.08)*(floorY-lip);
    float a=wetNoise(vec2(lane*.43,run*.22-t*8.));
    float b=wetNoise(vec2(lane*1.35+a,run*.56-t*15.));
    float spray=smoothstep(.68,1.,depth);
    float bubbles=wetNoise(vec2(p.x*.56+t*1.3,p.y*.85+t*6.));
    vec3 white=vec3(.91,.99,1.);
    vec3 stream=mix(base,vec3(.07,.37,.53),.37*(1.-a));
    stream=mix(stream,white,.82*smoothstep(.37,.91,.68*a+.32*b));
    stream=mix(stream,white,spray*smoothstep(.16,.81,bubbles));
    float crest=smoothstep(.7,.96,bubbles)*spray*.59;
    diffuseColor.rgb=mix(base,stream,mask*max(waterMask,crest));
   }
  `)
 }
 // Keep the entire climb on a single painting. Soften clipped side twigs
 // without making the main bark translucent or mirroring the crown.
 const trunkMaterial=basic({map:tree,alphaTest:.42})
 trunkMaterial.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float margin=min(vMapUv.x,1.-vMapUv.x);
   diffuseColor.a*=smoothstep(0.,.058,margin);
  `)
 }
 // End the painted row before the 3D ravine. The last trunk leaves the frame by parallax.
 for(let i=0;i<7;i++){
  const x=i*11.54-7.77,y=1+sin(i*4)*1.4,d=i%2?-1:1
  const geo=new T.PlaneGeometry(6.9+random()*2,80,18,88)
  const v=geo.attributes.position
  for(let j=0;j<v.count;j++){
   const height=v.getY(j)
   geo.attributes.uv.setY(j,.5+.494*Math.tanh(height/13))
   v.setZ(j,cos(v.getX(j)*.48)*1.2)
   v.setX(j,v.getX(j)+.21*sin(v.getY(j)*.31+i))
  }
  const m=mesh(mid,geo,trunkMaterial,x,y,-6-random()*2)
  m.renderOrder=-3
  m.scale.x=d;m.rotation.z=.14*sin(i*15)
 }
 // Preserve the seeded foreground layout after removing four distant trunks.
 for(let i=0;i<8;i++)random()
 for(let i=0;i<21;i++){
  const x=i*5.4-6
  bush(front,x,-3.81-random()*.32,3,5.8+random(),i%2?-1:1,0x6891a2)
  const top=bush(front,x+1,5.05+random(),3.3,5.8,i%2?-1:1,0x86b3a6);top.rotation.z=PI
 }
 branch(menu,branchMap,4.09,-.98,7.65,1,.72)
 const mossEdge=mossTuft(menu,2.17,-1.172,.83,1.17)
 mossEdge.scale.y=.41
 bush(menu,4.88,-.86,-.94,3.36,-1)
 bush(menu,4.75,-2.61,2.68,3.38)
 bush(menu,-4.5,-2.56,2.73,3.1,-1)
 bush(menu,-2.89,-2.94,2.6,2.15,1,0xbbd5cd)
 const coverBG=plane(menu,backdrop,0,0,-12,12.06,6.79)
 const moteMap=tex(canvas(64,64,c=>{
  for(let [radius,color] of [[32,'#ffdf4c00'],[31,'#ffca4325'],[18,'#ffda573d'],[10,'#fff7a9'],[6,'white']]){
    c.fillStyle=color;c.beginPath();c.arc(32,32,radius,0,PI*2);c.fill()
  }
 }))
 const motes=group(scene),dust=new T.BufferGeometry(),pos=new Float32Array(115*3)
 dust.setAttribute('position',new T.BufferAttribute(pos,3))
 const pts=new T.Points(dust,new T.PointsMaterial({map:moteMap,transparent:true,depthWrite:false,sizeAttenuation:false,size:16,opacity:.86,blending:T.AdditiveBlending}))
 pts.frustumCulled=false;motes.add(pts)
 const petals=[]
 for(let i=0;i<25;i++){
  petals.push(leaf(motes,i,.19))
 }
 const shadow=halo(scene,0x211322,0,0,.44,1.65,1.07,.84)
 const feet=baby.feet.map(()=>halo(scene,0x231228,0,0,0,.48,.36))
 const point=new T.Vector3()
 function update(t,cx,cy,h,title,player,scale,distance,pitch,yaw,film,cold,flex=0){
  high.rotation.z=flex
  high.position.y=9+2.6*sin(flex)
  rays(t,cx,cy,h,cold)
  sun.color.set(0xffebbe).lerp(dusk,cold)
  hemi.color.set(0xfff2d2).lerp(shade,cold)
  animateCreek(t,cx,cy)
  const smooth=u=>clamp(u)**2*(3-2*clamp(u))
  const ravineView=film?0:smooth((cx-63)/13)
  const approach=smooth((-cy-21)/13)
  cascadeTime.value=t
  panorama.visible=approach>0;panorama.material.opacity=approach
  const factor=1+12/distance
  panorama.scale.setScalar(factor*Math.max(1,h/10))
  panorama.position.set(cx-.29*(cx-133)-12*Math.tan(yaw),cy-12*Math.tan(pitch)+2.75,-12)
   forkNode.visible=hero.index<=fork.index+1&&Math.abs(cy-fork.y)<10
  for(let i=crown;i<bank;i++){
   const a=platforms[i]
   a.node.visible=i>=hero.index-1&&Math.abs(a.y-cy)<11&&(!a.broken||hero.crack<2.66)
  }
  menu.visible=title;level.visible=rear.visible=!title
  sun.target.position.set(cx,cy,0);sun.position.set(cx+5.7,cy+10,3.9)
  coverBG.scale.setScalar(1+12/distance)
  const span=(1+18/distance)*Math.max(1,h/8.3)
  // Anchor the painting in world space. Zoom must not scale its lateral
  // displacement from the origin, especially at the fork and the riverbank.
  const width=span+(Math.max(4.25,span)-span)*ravineView
  const coverage=width*(1+2.45*Math.max(0,Math.tan(pitch)-.12))
  rear.scale.set(coverage,coverage,1)
  const offset=cx*.5+ravineView*(width*6.5+.22*(cx-84)-cx*.5)
  rear.position.set(cx-offset-18*Math.tan(yaw),cy-18*Math.tan(pitch)+(cy<0?clamp(-cy/32)*3.4:-.22*cy),0)
  pts.material.size=title?17:12
  mid.position.set(cx*.09,(cy<0?cy*.79:cy*.2)+.37*Math.max(0,cy-5)-6*pitch,0)
  front.position.set(0,cy+3*pitch,0);front.visible=!film&&cy>-3&&hero.index<crown
  coverBG.position.x=.04*sin(t*.27)
  motes.position.set(cx,cy,0)
  for(let i=0;i<pos.length/3;i++){
   pos[i*3]=((i*35.4+sin(t*.58+i)*.25+t*(.062+.021*(i%7))-cx*.95+500)%25)-12.5
   pos[i*3+1]=((i*57.16+.11*t+.28*sin(t*.68+i)-cy*.67+120)%12)-6
   pos[i*3+2]=-1.86-i%3
  }
  dust.attributes.position.needsUpdate=true
  petals.forEach((m,i)=>{
   m.position.set(((t*.38+cos(t*.74+i)+i*14.39-cx*.88+500)%20)-10,5-((i*16.23+t*.37+.19*cos(t*2+i)+cy*.72)%10),i%2?1.3:-3)
   m.rotation.set(t*1.5+i,t*.87+i,sin(t*1.28+i)*.83)
  })
  const under=film&&player.x<-1.7&&player.y>=9?{y:9}:[...platforms,fork].filter(a=>!a.broken&&player.y>=a.y-.04&&(a.kind==='bank'?bankSupports(a,player.x):Math.abs(a.x-player.x)<a.w/2+.12)).sort((a,b)=>b.y-a.y)[0]
  const floor=under?.y??0,lift=Math.max(0,player.y-floor)
  shadow.visible=title||!!under&&baby.root.visible&&player.y>=floor-.04
  shadow.rotation.x=title?0:-PI*.5
  shadow.position.set(player.x+lift*.17,title?-1.042:floor+.034,title?.84:.18)
  shadow.scale.set(scale*(1+.22*lift),title?.19:scale,1)
  shadow.material.opacity=title?.85:.84*clamp(1-lift*.37)
  feet.forEach((m,i)=>{
   baby.feet[i].getWorldPosition(point)
   m.visible=!title&&shadow.visible
   m.rotation.x=-PI*.5;m.position.set(point.x,floor+.038,point.z)
   m.material.opacity=.93*clamp(1-(point.y-floor-.045)*4.8)
  })
 }
 return update
}


