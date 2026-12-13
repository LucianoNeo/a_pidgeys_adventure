import {paintedTexture} from './assets.js'
import {leaf} from './botany.js'
import * as T from 'three'
import landscape from '../arte/cachoeira.png'
import {mesh,group,oval,strand,sin,cos,ease} from './models.js'
import {feather,halo} from './forest.js'
import {player as p,platforms,last} from './logic.js'
import {sound,epilogue} from './audio.js'

const mix=T.MathUtils.lerp
const pulse=(a,b,t)=>sin(Math.PI*ease(a,b,t))
export const endTime=27
export const captions=[
 [13,17.82,'Pidgey ainda não sabia até onde suas pequenas asas poderiam levá-lo.'],
 [17.98,21.44,'Mas, pela primeira vez desde aquela manhã,'],
 [21.57,23.53,'sabia por onde começar.']
]
function gorge(sky){
 const map=paintedTexture(landscape)
 map.colorSpace=T.SRGBColorSpace
 const uniforms={art:{value:map},clock:{value:0},crop:{value:new T.Vector2()}}
 // The painted cliff stays fixed. The narrow veil of water and spray are
 // separate, animated layers whose positions follow the river in the painting.
 const bg=mesh(sky,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`
   uniform sampler2D art;
   uniform float clock;
   uniform vec2 crop;
   varying vec2 v;
   void main(){
    vec2 uv=(v-.5)*crop+.5;
    vec3 col=texture2D(art,uv).rgb;
    float y=uv.y;
    float center=.607+.054*pow(smoothstep(.23,.85,y),2.);
    float x=uv.x-center;
    float width=.067-.033*smoothstep(.24,.84,y);
    float mask=(1.-smoothstep(width*.48,width,abs(x)))*smoothstep(.22,.42,y)*(1.-smoothstep(.81,.85,y));
    float bands=sin(470.*x+sin(x*117.))+sin(960.*x+1.9);
    float streaks=sin(39.*y+clock*8.+bands*2.)*.5+.5;
    col+=vec3(.14,.16,.16)*mask*(streaks-.24);
    float fog=length((uv-vec2(.605,.276))*vec2(5.8,10.));
    col=mix(col,vec3(.94,1.,1.),(.23+.13*sin(clock*1.7+uv.x*31.))*(1.-smoothstep(.1,1.,fog)));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }))
 bg.frustumCulled=false;bg.renderOrder=-100
 sky.add(new T.HemisphereLight(0xfff2d5,0x90aeb3,1.79))
 const key=new T.DirectionalLight(0xffe1a0,3.1);key.position.set(4,6,-1);sky.add(key)
 const shade=halo(sky,'#241f19',0,0,-.08,1.76,.22,.84)
 const mist=Array.from({length:12},()=>halo(sky,'#edfaff',0,0,-1,3.6,1.25,.21))
 const leaves=Array.from({length:42},(_,i)=>leaf(sky,i,.18))
 return (t,ratio,place,baby)=>{
  const pull=ease(11,19,t),run=ease(11,13.7,t)
  const h=4.35+3.1*pull,view=h*Math.max(1,1.65/ratio)
  const z=.8+.2*pull,w=Math.min(1,ratio/1.78)*z,v=Math.min(1,1.78/ratio)*z
  uniforms.clock.value=t;uniforms.crop.value.set(w,v)
  const x=(.171+.115*run-.5)*view*ratio/w,y=-.243*view/v
  const pace=pulse(10.6,13.78,t)
  place(baby,x,y,0,.93,1,0,pace,0,.12+.46*ease(13.65,17.45,t),0,.33,13*t)
  const q=baby.root.userData.pose
  q.heading=1.32+1.13*ease(12.26,15.35,t)+.17*sin(t*1.1)
  q.glance=.22*sin(t*1.43)
  q.stretch=pulse(20.64,22.47,t)
  q.flight=.53*q.stretch
  shade.position.set(x,y+.014,-.08)
  mist.forEach((m,i)=>{
   m.position.x=(.105+.11*sin(i*7+t*.25))*view*ratio/w
   m.position.y=(-.216+.037*cos(i*3+t*.82))*view/v
   m.material.opacity=.14+.08*cos(i+t)
  })
  leaves.forEach((m,i)=>{
   m.position.set(((i*4.19+t*(.65+i%4*.43))%20)-10,4-((t*.71+i*2.7)%8)+.41*sin(i*2+t),i%5*.66)
   m.rotation.set(t*3+i,t+i*2,t*2+i)
  })
  return {cx:0,cy:0,h,yaw:0,pitch:0}
 }
}
export function finale(scene){
 const sky=new T.Scene(),vista=gorge(sky)
 const bank=group(scene),plume=feather(bank,true)
 bank.visible=false
 const base=platforms[last]
 bank.position.set(base.x+6,base.y,0)
 const drift=Array.from({length:28},(_,i)=>leaf(bank,i,.32))
 const calls=[[1.58,'chick'],[3.94,'echo'],[6.51,'chick'],[10.02,'flap'],[11.34,'memory'],[21.32,'flap'],[23.64,'learned']]
 function draw(t,prev,ratio,place,baby){
  bank.visible=t<11
  for(const [at,id] of calls)if(prev<at&&t>=at)sound(id)
  if(prev<13&&t>=13)epilogue.play().catch(()=>{})
  if(t>=13&&!epilogue.paused&&Math.abs(epilogue.currentTime-(t-13))>.28)epilogue.currentTime=Math.max(0,t-13)
  if(t>=11)return vista(t,ratio,place,baby)
  const approach=ease(0,2.4,t),peek=pulse(.36,2.64,t)
  const hold=ease(3.25,4.66,t)*(1-ease(5.9,6.78,t))
  const tuck=ease(6.18,7,t),look=ease(6.41,8.08,t)
  const dash=ease(7.23,11.52,t)
  const x=base.x+6+dash*3.36
  place(baby,x,base.y+.046,.15,.81,1,.46*peek,Math.min(1,dash*5),-.16*hold,-.35*peek-.35*hold+.31*look,0,.74,18*t)
  Object.assign(baby.root.userData.pose,{
   heading:1.13-.55*approach+.82*look,glance:-.76*peek+.22*look,
   stretch:peek,hug:hold,face:hold>.75?'joy':null,bank:-.14*hold,
   call:.68*pulse(1.58,1.88,t)+.76*pulse(6.5,6.82,t)
  })
  const lift=ease(2.09,3.45,t)
  plume.visible=lift>0&&tuck<1
  plume.position.set(.61-.39*hold-.14*tuck,.19+.54*lift-.16*hold,.65+.062*hold)
  plume.rotation.z=.63+sin(4*t)*.23-.62*hold
  plume.scale.setScalar(.72*lift*(1-tuck))
  drift.forEach((m,i)=>{
   const u=ease(6.23+i*.052,9.36+i*.052,t)
   m.position.set(-1.52+i*.122+u*3.86,.1+u*(1.88+sin(i))+.35*sin(u*9+i)*u,i%4*.3-.59)
   m.rotation.set(i+u*16,u*7,i*.23+u*9)
   m.visible=u>0&&u<1
  })
  return {cx:base.x+6+mix(1.69,.18,approach)+.63*look+dash*2.65,
   cy:base.y+mix(1.37,.69,approach)+.19*look+.94*dash,
   h:mix(8.44,2.62,approach)+1.13*look+1.61*dash,
   pitch:.305-.19*approach+.11*look,yaw:-.17+.51*approach-.64*look}
 }
 return {sky,draw,reset(){bank.visible=false;epilogue.pause();epilogue.currentTime=0}}
}
