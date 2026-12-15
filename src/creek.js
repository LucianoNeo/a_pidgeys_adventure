import {leaf,mossTuft,sprig} from './botany.js'
import {soil} from './perch.js'
import * as T from 'three'
import {group,mesh,oval,strand,canvas,tex,sin,cos,clamp,ease} from './models.js'
import {player as p,platforms,crown,fragile,log,fork,water,bank,last,bankSpacing,bankMounds} from './logic.js'
import {paintSurface,paintTerrain} from './paint.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Project the same painting across the entire bank, independent of mound size.
function paintBank(root,turf,earth){
 root.traverse(m=>{
  if(m.material!==turf&&m.material!==earth)return
  const grass=m.material===turf
  const geo=m.geometry=m.geometry.clone()
  geo.scale(m.scale.x,m.scale.y,m.scale.z)
  m.scale.setScalar(1)
  const {position:v,uv}=geo.attributes
  for(let i=0;i<v.count;i++){
   const x=v.getX(i)+m.position.x,z=v.getZ(i)+m.position.z
   const y=v.getY(i)+m.position.y
   // Keep the back slope below the walking plane, including the toes.
   const cap=(grass?-.012:-.16)+.52*ease(.56,2.05,-z)
   v.setY(i,Math.min(y,cap)-m.position.y)
   if(grass)uv.setXY(i,(x+.17*sin(z*2+x*.51))/3.45,(-z+.19*cos(x*1.32)+.12*sin(2*z+x))/3.45)
  }
  geo.computeVertexNormals()
 })
}
const stoneMap=tex(canvas(512,512,(c,w,h)=>{
 c.fillStyle='#bbc7bf';c.fillRect(0,0,w,h)
 for(let i=0;i<9500;i++){
  const x=w*Math.random(),y=h*Math.random()
  c.fillStyle=['#4161702b','#fef2c629','#13374e27','#fff4b523'][i%4]
  c.beginPath();c.ellipse(x,y,1+18*Math.random()**3,.9+3*Math.random(),.3*sin(x*.02),0,7);c.fill()
 }
}))
function rock(l,a,i){
 const stone=new T.MeshLambertMaterial({map:stoneMap,vertexColors:true})
 paintSurface(stone,.31)
 const geo=new T.SphereGeometry(1,26,17)
 const v=geo.attributes.position,colors=[]
 for(let j=0;j<v.count;j++){
  const x=v.getX(j),y=v.getY(j),z=v.getZ(j)
  const irregular=.99+.073*sin(8*x+i)*cos(7*z)+.025*sin(10*y+5*x)
  const top=y>.28
  const height=top?-.052+.045*y+.023*sin(x*13+i):1.45*(y-.28)-.045
  v.setXYZ(j,x*a.w*.55*irregular,height,z*1.11*irregular)
  const color=new T.Color(top?i%2?'#dbd49b':'#c1d5b4':y>.1+.15*sin(x*8+i)?'#91a561':y>-.17?'#80a4ac':'#485976')
  colors.push(...color.toArray())
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const b=mesh(l,geo,stone);b.receiveShadow=b.castShadow=true
 mossTuft(l,a.w*.18,-.043,.79,.86).scale.y=.49
}
function fern(parent,x,y,z,scale){
 const g=group(parent,x,y,z),geos=[]
 const colors=[]
 for(let j=-2;j<=2;j++){
  for(let n=1;n<=9;n++)for(const s of [-1,1]){
   const u=n/10,angle=j*.57+s*.74
   const geo=new T.SphereGeometry(1,5,4).scale(.035,.17*(1-u*.64),.021)
   geo.rotateZ(angle)
   geo.translate(-sin(j*.57)*u-.082*sin(angle),u*cos(j*.57)+.25*sin(u*3)+.08*cos(angle),.12*j)
   const c=new T.Color(j%2?'#66a744':'#a4c94e').multiplyScalar(.46+.56*u)
   for(let k=0;k<geo.attributes.position.count;k++)colors.push(...c.toArray())
   geos.push(geo)
  }
 }
 const geo=mergeGeometries(geos)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const frond=new T.MeshLambertMaterial({vertexColors:true})
 paintSurface(frond,.65)
 mesh(g,geo,frond)
 g.scale.setScalar(scale)
}
function riverBank(l,a,right,bark){
 const dir=right?1:-1
 const earth=new T.MeshLambertMaterial({map:stoneMap,color:0x5a5641})
 const turf=new T.MeshLambertMaterial({map:soil,color:0xf5f2df})
 paintTerrain(earth,.6)
 paintTerrain(turf,.28,true)
 for(let j=0;j<bankMounds;j++){
  const x=dir*j*bankSpacing
  const mound=oval(l,earth,x,-1.36,-.6,a.w*.51,1.22,2.39)
  const lawn=oval(l,turf,x,-.39,-.5,a.w*.51,.392,2.26)
  lawn.receiveShadow=mound.receiveShadow=true
  fern(l,dir*(a.w*.31+j*.74),-.09,-1.35,1+.32*cos(j))
  strand(l,bark,[[dir*5,-.12,-1.4],[dir*3,-.17,.8],[dir*1.6,-.36,1.56],[-dir*1.83,-1.63,1+j*.14]],.18)
 }
 for(let j=0;j<14;j++){
  const x=a.w*(j/14-.44)
  const y=-.5-.18*cos(j*6.97)
  oval(l,earth,x,y-.62,1.1,.43,.64,.52)
  oval(l,turf,x,y-.083,1.1,.44,.17,.49)
  if(j%3===0)fern(l,x,y,1.12,.38)
 }
 fern(l,-dir*a.w*.37,-.31,1.16,.79)
 for(let k=0;k<12;k++){
  const x=dir*(1.53+.16*k),y=.19+.15*sin(k*2)
  strand(l,'#639539',[[x,0,-.7],[x+.03,y,-.7]],.016)
  oval(l,k%2?'#fff3c8':'#ffac42',x,y,-.7,.074,.077,.06)
 }
 if(right)for(let k=0;k<4;k++){
  oval(l,earth,5+k*1.5,-1.27,-2-k,4.95,1.42,3.1)
  oval(l,turf,5+k*1.5,-.23,-2-k,4.93,.55,3.05)
  fern(l,3.11+k*1.43,.17,-2.55-k*.98,1.4)
 }
 paintBank(l,turf,earth)
 for(let i=0;i<14;i++){
  const x=dir*(-a.w*.36+i*(a.w*.72+bankSpacing*(bankMounds-1))/14)
  mossTuft(l,x,-.08,-.93+.16*sin(i*2),.72+.24*cos(i*5))
  if(i%3!==0)mossTuft(l,x,-.245,1.41+.09*cos(i),.7+.18*sin(i))
 }
 if(!right)return
 for(let i=0;i<4;i++)sprig(l,3.51+1.83*i,.58,-2.1-i,2.08,i%2?1:-1)
}
export function crossing(level,bark,feather,backdrop,nest,halo){
 const river=group(level)
 const flow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{clock:{value:0},woods:{value:backdrop}},
  vertexShader:`varying vec3 point;void main(){
   point=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
  fragmentShader:`varying vec3 point;uniform float clock;uniform sampler2D woods;
  float hash(vec2 p){return fract(sin(dot(p,vec2(73.1,157.7)))*3271.17);}
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
   vec2 uv=point.xz;float t=clock;
   float wide=noise(uv*vec2(.5,2.)-vec2(.64*t,0.));
   float n=noise(uv*vec2(2.,12.)-vec2(2.4*t,wide*3.));
   float glint=noise(uv*vec2(4.,27.)-vec2(6.*t,n));
   vec2 mirror=vec2(.5+.48*sin(uv.x*.19+.07*n),.51+uv.y*.038+.088*n);
   vec3 reflection=texture2D(woods,mirror).rgb;
   vec3 ink=mix(vec3(.015,.14,.21),vec3(.07,.57,.51),wide*.78+n*.22);
   ink=mix(ink,reflection,.18+.36*smoothstep(-1.,7.,-uv.y));
   ink+=vec3(.75,1.,.89)*smoothstep(.72,.92,glint*.41+n*.59);
   ink+=vec3(.83,.74,.36)*smoothstep(.69,.98,n*wide);
   gl_FragColor=vec4(ink,smoothstep(-6.8,-1.1,uv.y+wide*.63));
   #include <colorspace_fragment>
  }`
 })
 const sheet=mesh(river,new T.PlaneGeometry(110,23),flow,133,water,2)
 sheet.rotation.x=-Math.PI/2
 sheet.renderOrder=-2
 const wakes=[]
 for(let i=bank;i<=last;i++){
  const a=platforms[i],l=a.node
  if(a.kind==='bank'){riverBank(l,a,i===last,bark);continue}
  if(a===log){
   const trunk=mesh(l,new T.CylinderGeometry(.62,.67,a.w,22),bark,0,-.63,0)
   trunk.rotation.z=Math.PI/2;trunk.receiveShadow=true
   for(const s of [-1,1])for(let k=0;k<6;k++){
    const disk=mesh(l,new T.CircleGeometry(.57-k*.091,22),new T.MeshLambertMaterial({color:k%2?0xd5a566:0x97592e,side:T.DoubleSide}),s*(a.w/2+.01+.004*k),-.63,0)
    disk.rotation.y=Math.PI/2
   }
   // Follow the cylinder's crown instead of planting grass on a flat platform.
   for(let k=0;k<6;k++){
    const x=-1.76+k*.69,z=.34+.12*sin(5*k)
    const surface=-.63+Math.sqrt(.64**2-z*z)
    mossTuft(l,x,surface+.025,z,.93).scale.y=.68
   }
   sprig(l,-1.38,.34,-.38,.84,-1)
   strand(l,bark,[[-1,-.32,-.22],[-1.28,.15,-.33],[-1.66,.38,-.42]],.091)
  }else rock(l,a,i)
  const wake=group(river,a.x,water+.014,0)
  for(let j=0;j<3;j++){
   const ring=mesh(wake,new T.RingGeometry(.94,.98,54,1,.53*j,4.7),new T.MeshBasicMaterial({color:0xc3fff3,transparent:true,depthWrite:false,side:T.DoubleSide}))
   ring.rotation.x=-Math.PI/2
   wakes.push({ring,a,j,wake})
  }
 }
 const home=group(platforms[bank].node,0,.11,.05)
 const cradle=nest(home)
 cradle.scale.set(.78,.75,1.24)
 for(const side of [-1,1])mossTuft(home,side*.86,-.046,.27,.93)
 const warmth=halo(home,'#ffbd46',0,.41,-.52,4.1,3.1)
 const light=new T.PointLight(0xffbf57,0,3.6)
 light.position.set(.24,.94,.61);home.add(light)
 const sparks=Array.from({length:19},()=>{
  const g=group(home)
  halo(g,'#ffd431',0,0,0,.55,.55,.95)
  oval(g,new T.MeshBasicMaterial({color:0xfffee1}),0,0,0,.036,.036,.036)
  return g
 })
 const leaves=Array.from({length:23},(_,i)=>leaf(level,i,.35))
 const clue=platforms[last].item=feather(level,true)
 clue.scale.setScalar(1.28)
 const drops=Array.from({length:8},()=>oval(level,'#fff1c0',0,0,0,.035,.035,.035))
 return (t,cx,cy)=>{
  const a=platforms[p.index],end=platforms[last]
  river.visible=cy<-25
  flow.uniforms.clock.value=t
  for(const {ring,wake,j,a} of wakes){
   const f=(t*.8+j/3)%1
   wake.position.x=a.x+.36*f;ring.scale.set(a.w*.48+.72*f,1.26+.57*f,1);ring.material.opacity=.72*(1-f)
  }
  const near=Math.abs(cx-platforms[bank].x)<13&&cy<-29
  home.visible=near
  const age=2.65-p.rest
  const glow=p.checkpoint?ease(.18,.97,age):0
  warmth.material.opacity=.17+glow*(.53+.07*sin(t*3))
  light.intensity=near?.15+glow*1.43:0
  if(near)sparks.forEach((g,i)=>{
   const rise=p.waking||i<6?0:ease(.35+i*.03,2.35+i*.015,age)
   const spin=2.4*i+t*1.2+rise*10
   const radius=1.07+.24*sin(i+2*t)-.58*sin(rise*Math.PI)
   g.visible=i<6||p.rest>0&&!p.waking
   g.position.set(cos(spin)*radius,.48+.33*sin(i*5+t*2)+rise*2.6,.62*sin(spin))
   g.scale.setScalar((.72+.32*sin(t*3+i))*(i<6?1:glow*(1-ease(.63,1,rise))))
  })
  log.node.position.set(log.x,log.y,0)
  log.node.rotation.z=.029*sin(t*2.8)
  const fall=Math.max(0,p.crack-1.86)
  fragile.node.visible=fall<.8
  fragile.node.position.y=fragile.y+.049*sin(p.crack*51)*Math.min(1,p.crack*2)-10*fall*fall
  fragile.node.rotation.z=-.06*Math.min(1,p.crack)-fall
  leaves.forEach((m,j)=>{
   const age=p.crack-j*.064
   m.visible=age>0&&age<1.36
   m.position.set(fragile.x+1.75*cos(j*7)+age*.41,fragile.y-.06-age*age*2,.6+.22*sin(j))
   m.rotation.set(age*5,j*3,age*4)
  })
  clue.visible=p.index>=crown&&!p.collected
  clue.scale.setScalar(1.28)
  if(!p.collected){
   if(p.checkpoint){
    const lift=ease(.91,1,p.drift)
    clue.position.set(102.3+(end.x+.48-102.3)*p.drift,water+.27+lift*2.06+.09*sin(t*3),1.12-.4*lift)
    clue.rotation.z=1.63*(1-lift)+.12*sin(4*t)
   }else if(p.index>=crown){
    const next=p.index===fork.index-1&&p.x>a.x+1?fork:platforms[p.index+1]
    const u=clamp((a.y-p.y)/(a.y-next.y))
    const dest=platforms[Math.min(bank,p.index+2)]
    clue.position.set(T.MathUtils.lerp(next.x,dest.x,u)+.32*sin(t*2),next.y+.84-3.65*u+.18*sin(t*2.5),.62)
    clue.rotation.z=.56*sin(t*2.6)
   }
  }else if(p.lesson>9.24){
   const u=(10-p.lesson)/.76
   clue.visible=true;clue.scale.setScalar(1.28*(1-u*u))
   clue.position.set(end.x+.48+(p.x-end.x-.48)*u,end.y+1+.56*sin(u*3.14)-.4*u,.73)
   clue.rotation.z=u*3
  }
  drops.forEach((m,i)=>{
   m.visible=clue.visible
   m.position.copy(clue.position);m.position.x+=.56*cos(i*2+t);m.position.y+=.67*sin(i*2+t*1.26)
   m.scale.setScalar(.026+.015*sin(i+t*5))
  })
 }
}
