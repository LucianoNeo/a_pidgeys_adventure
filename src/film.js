import {leaf,orchardFruit} from './botany.js'
import * as T from 'three'
import {ease,sin,cos,group,oval,clamp} from './models.js'
import {halo} from './forest.js'
import {createBattle} from './battle.js'
import {grasp,clash} from './contact.js'
import calls from '../som/chamados.json'
import cues from '../som/cues.json'
// The edit omits six seconds in a pause between Aria takes.
export const duration=95.4
const storyTime=t=>t<53.28?t:t+6
// Map story beats to the existing duel choreography, preserving impact timing.
const raiseCue=cues.find(([, ,line])=>line.includes('ergueu a cabeça'))
const beats=[[0,0],[5,3],[9,4.45],[15,4.84],[16,4.85],[22,8.84],[29,11.2],[33,11.8],[40.8,12.82],[43.6,15.53],[47,17.08],[59.28,29.36],[64,30.54],[69.3,34.66],[75.7,38.75],[88,41],[98,46],[duration+6,47.6]]
function choreography(now){
 const i=beats.findIndex(([at])=>at>now)
 if(i<=0)return 47.6
 const [a,x]=beats[i-1],[b,y]=beats[i]
 return x+(y-x)*(now-a)/(b-a)
}
// Smooth paths inside shots. A repeated timestamp gives an explicit cut.
function track(t,keys){
 let i=0
 while(i+1<keys.length&&keys[i+1][0]<=t)i++
 const [a,...from]=keys[i],[b,...to]=keys[i+1]||keys[i]
 if(b===a)return from
 const s=ease(a,b,t)
 return from.map((x,k)=>x+(to[k]-x)*s)
}
// Seconds, focus X and Y, view height, roll, azimuth. The lens opens back to the side view.
const shots=[
 [0,-1.5,3.22,7.8,0,-.05],[4.85,0,.84,3.97,0,.076],
 [4.85,.71,1.03,2.7,0,-.09],[8.84,.61,1.08,2.28,0,.062],
 [8.84,.05,.61,1.96,0,.01],[11.8,.04,.65,1.77,0,-.045],
 [12.82,.12,1.42,4.3,-.02,0],
 [12.82,1.2,3.92,4.8,.055,.035],[15.53,-.58,3.64,4.15,-.03,-.07],
 [15.53,-.32,1.38,4.51,0,.042],[16.67,-.4,2.35,5.83,.045,.04],
 [17.08,-.4,2.98,3.7,.052,-.05],[17.81,-.6,2.68,5.68,-.045,-.073],
 [18.96,.55,3.4,4.72,-.07,.076],[19.72,.01,3.08,6.09,.047,.01],
 [20.63,-.53,2.48,3.76,.04,-.025],[21.4,-1.24,1.29,4.7,-.041,0],
 [21.4,.75,1.28,3.64,0,-.04],[22.54,1.03,1.55,3.86,-.02,.061],
 [22.86,1.09,1.46,3.44,-.028,.08],[24.1,2.71,2.95,5.56,.044,-.028],[26.66,6.24,5.46,6.42,.027,.0],
 [26.66,-2,.48,3.65,-.018,.55],[27.48,-2.03,.55,3.85,0,.58],[30.75,-1.55,.45,3.45,0,.48],
 [30.75,2.08,1.09,5.13,.041,-.02],
 [30.75,.1,.79,3.4,0,-.109],[34.48,.04,.69,1.95,0,.061],
 [36.44,.24,.85,2.51,0,.052],[39.6,.97,1.03,5.2,0,0]
]
const father=[
 [0,-1.34,.03,0],[5,-1.28,.03,-.04],[11,-1.31,.04,0],[13,-1.23,.04,.07],
 [15.82,-1.2,.03,-.15],[16.4,-.43,1.26,.45],[17.08,-.76,2.07,.21],
 [17.43,-1.59,1.25,-.44],[18,-1.78,1.85,.41],[18.96,.09,2.58,.04],
 [19.5,-.82,2.95,.44],[20.1,-1.36,2.01,.22],[20.63,-.91,1.71,-.08],
 [20.81,-1.39,1.82,.55],[21.11,-1.84,1.21,-.18],[21.36,-2.02,.026,-.68],[21.53,-2.18,.18,-.38],[21.83,-2.23,.04,-.17],
 [26.82,-2,.04,-.17],[29.32,-2,.04,-.17],[29.63,-1.66,.49,.03],
 [30.25,.5,1.16,.14],[30.75,1.99,.75,-.11],[31.72,7.41,-1.48,-.29]
]
const intruder=[
 [12.53,7.6,4.2,-1.6,-.1],[14.65,-.27,3.04,-1,-.09],[15.67,-5.8,4.11,-1,.16],
 [15.67,6.41,4,.44,-.32],[16.48,2.71,2.31,.44,-.25],[17.08,.05,2.1,.54,-.12],
 [17.47,1.74,2.87,.32,.56],[18.1,3.01,3.31,-.6,-.23],[18.96,.96,2.52,-.45,-.12],
 [19.42,1.81,2.25,.03,.15],[19.91,2.65,3.56,.15,.18],[20.63,-.13,1.69,.43,-.41],
 [21.1,-1.21,2.5,.54,.47],[21.72,-.01,3.45,.3,.07],[22.54,1.06,1.41,-.055,-.16]
]
const strikes=[[17.08,-.34,2.91],[18.96,.55,3.42],[20.63,-.58,2.49],[22.54,1,1.5]]
export function createFilm(scene,baby,ma,pa,stranger){
 const fx=group(scene),battle=createBattle(fx,track)
 const fallenBounds=new T.Box3(),fallenParent=new T.Vector3(),fallenPoint=new T.Vector3()
 const fallenVertexCache=new WeakMap()
 const caption=document.getElementById('line'),curtain=document.getElementById('curtain')
 const accent=halo(fx,0xfff6b6,0,0,2.38,1,1)
 const debris=Array.from({length:19},(_,i)=>oval(fx,['#fee9af','#fff6e7','#7995d3'][i%3],0,0,1.9,.13,.036,.011))
 const plumes=Array.from({length:6},(_,i)=>oval(fx,i%2?'#ff8385':'#d93f61',0,0,1,.144,.048,.018))
 const berries=group(fx)
 orchardFruit(berries)
 const leaves=Array.from({length:14},(_,i)=>leaf(fx,i,.35))
 // The GLBs are anchored at the claw tips. Sink those tips into the moss
 // so the pads bear weight, and keep breathing above the legs.
 function footing({root},depth){
  const pads=['LFoot','RFoot'].map(name=>{
   const shade=halo(fx,0x160d12,0,0,0,1.04,.63)
   shade.rotation.x=-Math.PI/2
   return {name,shade}
  })
  return flex=>{
   const {modelRoot,bone,pose}=root.userData
   const w=root.visible&&modelRoot?.visible?pose.planted:0
   if(w){
    modelRoot.position.y*=1-w
    root.position.y=T.MathUtils.lerp(root.position.y,(2.6+root.position.x)*sin(flex)-depth,w)
   }
   for(const {name,shade} of pads){
    const foot=w&&bone(name)
    shade.visible=!!foot
    if(!foot)continue
    scene.worldToLocal(foot.getWorldPosition(shade.position))
    shade.position.x+=.094*pose.dir
    shade.position.z+=.045
    shade.position.y=.031+(2.6+shade.position.x)*sin(flex)
    shade.rotation.set(-Math.PI/2,-flex,0)
    shade.material.opacity=.96*w
   }
  }
 }
 const fatherFeet=footing(pa,.038),motherFeet=footing(ma,.036)
 function actor(model,t,x,y,z,size,...pose){
  if(model.root.userData.modelAnchor)
   model.root.userData.modelAnchor.position.y=model.root.userData.modelAnchorBaseY
  model.root.position.set(x,y,z);model.root.scale.setScalar(size);model.pose(t,...pose)
 }
 function draw(elapsed){
  const now=storyTime(elapsed)
  const clock=choreography(now)
  const t=clock<17.65?clock:clock<25.65?17.65:clock-8
  pa.root.rotation.set(0,0,0)
  fx.visible=true
  const cue=cues.find(([a,b])=>a<=now&&now<=b)
  const text=cue?.[2]||''
  if(caption.textContent!==text)caption.textContent=text
  caption.style.opacity=cue?ease(cue[0],cue[0]+.12,now)*(1-ease(cue[1]-.2,cue[1],now)):0
  curtain.style.opacity=0
  const [cx,cy,h,roll,yaw]=track(t,shots)
  const cold=ease(11.95,13.39,t)*(1-.57*ease(25.35,39.6,t))
  const danger=ease(11.98,13.42,t),carry=ease(22.84,26.52,t),grab=ease(22.52,22.75,t)
  const lift=ease(22.81,23.7,t),struggle=grab*(1-.57*ease(23.5,25.8,t))
  const swing=sin((t-22.82)*6.2)*struggle
  const shock=ease(20.62,20.72,t)*(1-ease(20.85,21.23,t))
  const crash=ease(21.31,21.38,t)*(1-ease(21.41,21.69,t))
  const [px,py,tilt]=track(t,father),injury=ease(20.62,20.83,t)
  const fatherBlink=t===17.65?58.001:undefined
  const spread=ease(15.61,16.31,t)-ease(20.63,21.39,t)+.72*ease(27.82,28.54,t)
  const pc=1-.73*ease(27.21,28.1,t)
  pa.root.visible=t<31.72
  actor(pa,t,px,py, .89*ease(27.3,28.21,t),1.19,1,spread,.73*(ease(26.8,27.22,t)-ease(28,28.4,t)),tilt,
   -.26+.61*danger-.42*spread,injury*pc,.49+.13*sin(t*1.72))
  Object.assign(pa.root.userData.pose,{
   t:fatherBlink??t,
   injury,face:shock+crash>.12||t>21.58&&t<26.94?'pain':injury?'tired':danger?'focus':null,
   bank:.83*shock+.42*crash+.19*injury*pc,kick:shock,cry:.8*shock+.57*crash,
   sweep:ease(18.74,18.97,t)-ease(18.97,19.2,t)
  })
  // Continue the roll from the aerial shot, with the breast supported by the bough.
  function fallen(roll,groundY,x,weight,age=now-59.28,progress=1,heading=1.19,startY=groundY,kinematic=false){
   const root=pa.root
   const pose=root.userData.pose
   const after=Math.max(0,age)
   const impact=age<0?0:Math.exp(-after*8.5)
   const compression=age<0?0:Math.exp(-after*13)
   const recoil=age<0?0:sin(after*18)*Math.exp(-after*4.2)
   const settle=age<0?0:ease(.04,.67,after)
   const breath=age<.38?0:Math.sin(after*3.2)*.012*(1-ease(3.6,5.2,after))
   const bank=roll+.15*impact-.055*ease(.22,.9,after)
   const blend=T.MathUtils.clamp(weight,0,1)
   const previousY=root.position.y
   const modelAnchor=root.userData.modelAnchor
   if(modelAnchor)
    modelAnchor.position.y=T.MathUtils.lerp(root.userData.modelAnchorBaseY,root.userData.modelAnchorCenterY,blend)
   root.position.x=T.MathUtils.lerp(root.position.x,x,blend)
   root.position.z=T.MathUtils.lerp(root.position.z,0,blend)
   root.position.y=0
   root.rotation.set(0,0,-.04*blend,'YXZ')
   const poseTarget={
    bank:0,tilt:-.73-.08*impact+.04*recoil,
    impact,prone:1,headLag:.42*impact-.24*settle+recoil,
    spineFold:.38+.44*impact-.12*settle,
    wingSplay:1,
    brace:.82*impact+.05*(1-settle),
    braceFeet:.68*impact+.025*(1-settle),
    knee:.62*impact-.09*settle,
    tailLift:.44*impact-.025*settle,
    cry:.86*impact*(1-ease(.12,.38,after)),
    kick:.43*compression+.17*impact,
    hurt:.28*impact+.1*(1-settle),
    flight:age<0?.2*(1-progress):.04*(1-settle),
    look:0,
    injury:1,
    heading:.92
   }
   for(const [key,value] of Object.entries(poseTarget))
    pose[key]=T.MathUtils.lerp(pose[key]||0,value,blend)
   pose.face=impact>.2?'pain':blend>.25?'pain':'tired'
   const baseScale=root.scale.x
   root.scale.x=T.MathUtils.lerp(root.scale.x,baseScale*(1+.045*impact),blend)
   root.scale.y=T.MathUtils.lerp(root.scale.y,baseScale*(1-.2*impact+.045*compression),blend)
   root.scale.z=T.MathUtils.lerp(root.scale.z,baseScale*(1+.045*impact),blend)
   if(age>3&&t<30.25){
    const ready=ease(27.41,27.91,t)
    const press=ease(28.08,28.83,t)
    const dip=ease(28.9,29.29,t)-ease(29.29,29.58,t)
    const release=ease(29.32,30.25,t)
    pose.face=ready>.55?'tired':'pain'
    pose.heading=T.MathUtils.lerp(.92,Math.PI/2-(pose.yaw??.49),1-blend)
    pose.headLag-=ready*blend*.48
    pose.knee+=.74*(ease(27.94,28.45,t)-press)+.62*dip
    pose.tilt-=.15*dip
    pose.flight=T.MathUtils.lerp(press*.85,pose.flight,release)
    pose.gustFlap=T.MathUtils.lerp(-.38+.3*press+1.04*ease(28.92,29.32,t)-1.95*ease(29.32,29.65,t),sin(t*13),release)
   }
   root.userData.rig?.(0,pose.dir??1,pose.yaw??.51,pose.t??now)
   root.updateMatrixWorld(true)
   let bottom=0
   const modelRoot=root.userData.modelRoot
   if(modelRoot){
    const skinMesh=root.userData.skinMesh
    if(skinMesh){
     const geometry=skinMesh.geometry,index=geometry.index,positions=geometry.getAttribute('position')
     fallenBounds.makeEmpty()
     const torsoVertices=root.userData.torsoVertices
     if(torsoVertices?.length){
      for(const vertex of torsoVertices){
       skinMesh.getVertexPosition(vertex,fallenPoint)
       fallenBounds.expandByPoint(fallenPoint.applyMatrix4(skinMesh.matrixWorld))
      }
     }else{
      const total=index?.count??positions.count,start=Math.max(0,geometry.drawRange.start||0)
      const end=Math.min(total,start+(Number.isFinite(geometry.drawRange.count)?geometry.drawRange.count:total))
      let cache=fallenVertexCache.get(skinMesh)
      if(!cache){cache=new Map();fallenVertexCache.set(skinMesh,cache)}
      const key=start+':'+end
      let vertices=cache.get(key)
      if(!vertices){
       const unique=new Set()
       for(let i=start;i<end;i++)unique.add(index?index.getX(i):i)
       vertices=[...unique];cache.set(key,vertices)
      }
      for(const vertex of vertices){
       skinMesh.getVertexPosition(vertex,fallenPoint)
       fallenBounds.expandByPoint(fallenPoint.applyMatrix4(skinMesh.matrixWorld))
      }
     }
    }else fallenBounds.setFromObject(modelRoot,true)
    root.parent?.getWorldPosition(fallenParent)
    bottom=fallenBounds.min.y-fallenParent.y
   }else bottom=-.68*Math.abs(sin(bank))
   const targetY=groundY-bottom+.005*blend
   const fallProgress=clamp(progress)
   const bounce=age<0?0:Math.max(0,sin(after*15))*Math.exp(-after*4.2)*.065
   const physicalY=age<0?Math.max(targetY,startY+(targetY-startY)*fallProgress*fallProgress):targetY+bounce
   root.position.y=age>3?T.MathUtils.lerp(Math.max(targetY,.026+root.userData.modelAnchorBaseY-modelAnchor.position.y-.48*blend),previousY,ease(29.32,29.62,t)):kinematic?physicalY:T.MathUtils.lerp(previousY,physicalY,blend)
  }
  if(t>=21.36&&t<30.25){
   const rise=ease(27.96,29.24,t)
   const age=now-59.28
   const roll=(1.49+.045*sin(age*10)*Math.exp(-age*3)-.07*ease(26.78,27.17,t))*(1-rise)
   const launch=ease(29.32,30.25,t)
   pa.root.position.z*=launch
   fallen(roll,.026,px-.35,1-rise,age,1-rise,1.19,Math.max(.026,py))

  }
  const protect=ease(14.23,15.6,t)-ease(20.83,21.85,t)
  const mx=1.22+7.1*carry-.28*protect-.12*swing
  const my=.046+.08*protect+3.91*carry+.69*lift+.084*lift*sin((t-23)*7.4)
  const song=0,call=0
  berries.visible=now>9&&now<59
  const wind=ease(17,19,now)-ease(21.6,23,now)
  leaves.forEach((m,i)=>{
   m.visible=wind>0||now>72&&now<76||now>99.4&&now<100.94
   const q=(now*.64+i*.163)%1
   m.position.set(q*14-6,i%5-.44+.39*sin(now*6+i)-(now>99?9*q:0),1+i%3*.34)
   m.rotation.set(now*7+i,0,now*3+i)
  })
  ma.root.visible=t<26.84
  actor(ma,t,mx,my,-.055,1.07,-1,.54*protect+(.38+.2*sin(t*9))*struggle,0,-.11*protect-.32*grab+.19*swing,
   -.28+.54*danger-.38*grab+call*.21,0,.44+.12*cos(t)-.25*grab,0,song===7.54?call:0)
  Object.assign(ma.root.userData.pose,{
   face:t>=22.52&&(t<23.08||sin(t*8)>.72)?'pain':t>7.46&&t<8.59?'joy':null,
   cry:grab*(.53+.41*sin(t*14)),kick:.73*struggle,bank:.27*swing,brace:.4*grab
  })
  const [sx,sy,sz,bank]=track(t,intruder)
  stranger.root.visible=t>=12.53&&t<26.84
  actor(stranger,t,t>=22.54?mx:sx,t>=22.54?my+1.32:sy,sz,t<15.67?1.05:1.32,
     t<20.98?-1:1,1,0,bank+.09*sin(t*4),-.19,0,t<15.67?1.06:.61)
  const grasping=ease(21.72,22.44,t)
  Object.assign(stranger.root.userData.pose,{
   heading:t>20.67?-.96+2.34*ease(20.67,21.86,t):undefined,
   reach:grasping,grip:grab,bank:.13*sin(t*3.4)*(1-grasping)+.058*swing,
   sweep:ease(20.44,20.63,t)-ease(20.63,20.88,t)
  })
  const duck=ease(16,16.62,t)-ease(23.04,24,t)
  actor(baby,t,-.32*(1-ease(23,25,t))+.55*ease(26.15,26.5,t),.036+(song===11.02?.086*call:0),.27,.81,1,.55*ease(22,23,t)*(1-ease(24,25,t)),0,-.14*duck,
   .19+.32*danger+.23*call-.58*(ease(28.5,30.9,t)-ease(34.3,34.85,t)),.63*duck,.56+.19*sin(t*1.07),0,song===11.02?call:0)
  baby.root.scale.y*=1-.21*duck
  Object.assign(baby.root.userData.pose,{
   face:t>=11&&t<11.92?'joy':shock+crash>.1||t>=22.54&&t<22.88?'pain':t>12&&t<26?'fear':t>30.9&&t<33.82?'tired':null,
   cry:.45*(ease(12.05,12.37,t)-ease(15.23,15.81,t))+.73*(ease(22.45,22.7,t)-ease(24,24.4,t))
  })
  if(now<40.8){
   const arrival=ease(9.4,14.15,now),dip=ease(14.15,14.86,now)-ease(15,15.75,now)
   const flight=1-ease(13.69,14.44,now)
   pa.root.visible=now>9
   actor(pa,now,-1.49-6.4*(1-arrival),.04+3.1*(1-arrival)+.28*flight*sin(now*4),0,1.19,1,flight,0,-.37*dip,-.26-.22*dip,0,.48)
   pa.root.scale.y*=1-.09*(ease(14,14.15,now)-ease(14.15,14.58,now))
   Object.assign(pa.root.userData.pose,{cry:.28*(1-ease(14.85,15.1,now))})
   const shelter=ease(17.45,18.52,now)-ease(20.91,21.86,now)
   actor(ma,now,mx,.046,-.055,1.07,-1,.54*shelter,0,-.15*shelter,-.26,0,.4)
   Object.assign(ma.root.userData.pose,{shelter,face:shelter>.65?'joy':null})
   const turn=ease(9,10,now)-ease(15.45,16.42,now)+ease(24,25,now)-ease(26,27,now)
   const tryFly=ease(22.38,22.9,now)-ease(23.96,24.5,now)
   const listen=ease(33.16,34.44,now)
   const flinch=ease(35.15,35.31,now)-ease(35.31,35.64,now)
   const fear=ease(35.15,35.47,now)
   const crouch=fear
   const tremble=.019*sin(41*now)*crouch
   const retreat=.14*shelter+.11*tryFly+.32*fear
   actor(baby,now,-retreat+tremble,.04+.21*tryFly*Math.abs(sin(now*5)),.27,.81,1,.53*tryFly,0,
    -.23*shelter-.12*flinch,.27-.41*dip-.41*shelter-.3*listen-.32*crouch,0,.6)
   baby.root.scale.y*=1-.24*shelter-.27*crouch-.09*flinch
   Object.assign(baby.root.userData.pose,{heading:.94-1.92*turn+.37*listen*sin(now*3)-.62*fear,
    bank:.15*listen*sin(4*now)+tremble,glance:.16*fear*sin(6*now),
    face:flinch>.79?'pain':fear?'fear':shelter>.5?'joy':null,cry:tryFly*.48+.85*flinch+.42*crouch})
  }
  // The first wingbeat draws his attention sideways. He only looks up on “ergueu”.
  if(now>=40.8&&now<raiseCue[1]){
   const up=ease(raiseCue[0]+.81,raiseCue[1]-.09,now)
   const pose=baby.root.userData.pose
   pose.look=T.MathUtils.lerp(-.35,pose.look,up)
   pose.tilt=T.MathUtils.lerp(-.12,pose.tilt,up)
   pose.hurt*=up
   pose.flight*=up
   baby.root.scale.y=T.MathUtils.lerp(.81*.73,baby.root.scale.y,up)
  }
  if(now>75.68){
   const search=ease(76,77,now)-ease(84,86,now)
   const sad=ease(85.44,87.38,now)-ease(90.45,91.87,now)
   const run=ease(91.84,95.55,now),bend=ease(98.35,99.25,now)-ease(99.25,99.48,now)
   const air=clamp((now-99.36)/1.52),brake=ease(.48,.88,air)
   const x=2.38*run+2.62*(1-(1-air)**1.35)
   const y=Math.max(-9,5.2*air-18.2*air*air+4*Math.max(0,(air-.6)/.4)**2)
   const peek=ease(93.55,94.78,now)-ease(95.21,95.89,now)
   const peer=ease(95.85,96.64,now)-ease(97.36,98.23,now)
   const hesitate=ease(94.97,95.38,now)-ease(95.6,96.17,now)
   const drop=ease(.08,.42,air)*(1-brake)
   const age=now-100.88
   const impact=ease(0,.094,age)-ease(.094,.319,age)
   const settle=ease(.18,.32,age)-ease(.32,.51,age)
   const nod=ease(.027,.141,age)-ease(.141,.4,age)
   const feet=brake*(1-ease(0,.11,age))
   const wings=(.39+.4*brake)*ease(0,.11,air)*(1-ease(.054,.24,age))
   const listenDown=.59*peek+.76*peer+.55*drop
   actor(baby,now,x-.12*hesitate,y,.15,.81,1,wings,sin(run*Math.PI)*.54,
    -.15*peer-.17*peek-.26*drop+.12*feet-.19*bend-.29*impact,
    .16*search-.48*sad-listenDown+.17*hesitate-.22*nod+.09*settle,0,.54,run*10)
   const afraid=(now>94.3&&now<97.62)||(air>.18&&age<0)
   Object.assign(baby.root.userData.pose,{
    heading:1.03-2.12*search*(.5+.5*sin(now*1.61))-.46*hesitate+.24*peer,
    bank:.14*peek-.095*peer+.2*drop*sin(air*10)+.09*impact,
    face:age>=0&&age<.146?'pain':age>=.146&&age<.24||sad>.52?'tired':afraid?'fear':null,
    down:true,cry:.28*peer+.43*drop+.32*nod,braceFeet:feet,knee:bend*.7+impact,
    tailLift:.29*peer+.42*nod-.17*settle,
    gustFlap:.42*sin(air*22)+.49*feet-.57*impact})
   baby.root.scale.y*=1-.22*bend-.22*impact+.047*settle-.07*hesitate
  }
  for(let i=0;i<plumes.length;i++){
   const a=t-22.63-i*.38,m=plumes[i]
   m.visible=a>=0&&a<4.1
   if(!m.visible)continue
   m.position.set(1+7*ease(22.54,26.94,t-a)+a*.82+.38*sin(5*a+i),1+4.5*ease(22.54,26.94,t-a)+.42*sin(a*2)-a*.66,1.27)
   m.rotation.set(a*4,0,a*4+i)
  }
  const [at,x,y]=strikes.filter(([s])=>s<=t).at(-1)||[-10,0,0]
  const a=t-at,impact=1-ease(.01,.28,a)
  accent.visible=a<.24;accent.material.opacity=impact*(at===22.54?.42:.78)
  accent.position.set(x,y,2.4);accent.scale.setScalar(1.42+a*6)
  debris.forEach((m,i)=>{
   m.visible=a<1.1
   if(!m.visible)return
   let theta=i*2.4,vel=2.6+i%4
   m.position.set(x+vel*a*cos(theta),y+vel*a*sin(theta)-3.85*a*a,1.94)
   m.scale.set((.16+i%3*.048)*(1-a/1.1),.033*(1-a/1.1),.017)
   m.rotation.set(a*5+i,0,theta+a*1.86)
  })
  pa.root.userData.pose.planted=ease(13.95,14.15,now)*(1-ease(15.82,16.1,t))
  ma.root.userData.pose.planted=1-ease(22.52,22.83,t)
  if(clock>=17.65&&clock<25.65){
   debris.forEach(o=>o.visible=false)
   const shot=battle.draw(clock,pa,stranger)
   if(clock>22.04){
    const fall=clamp((clock-22.04)/1.32)
    const roll=1.51*ease(.1,.96,fall)
    const x=-3.56+1.54*ease(0,1,fall)
    const impactAge=clock-23.36
    if(fall>0)fallen(roll,.026,x,fall,impactAge,fall,.35+.29*ease(19.12,21.14,clock),3.34,true)
    const thud=Math.max(0,impactAge)
    shot.flex+=(impactAge<0?0:.035*Math.sin(thud*45)*Math.exp(-thud*7))
   }
   return shot
  }
  battle.clear()
  if(now>75.68){
   const [x,y,size]=track(now,[[75.68,2.08,1.09,5.13],[79,0,.86,3.3],[84,.1,.75,2.47],[88.65,.1,.68,2.1],[92.32,1,.7,4],[94.94,2.56,.68,2.78],[96.71,2.83,.37,2.52],[98.85,3.75,-3.65,14.7],[99.36,3.79,-3.55,14],[99.96,4.23,-.96,7.8],[100.42,4.89,-3.5,6.6],[100.88,5.33,-8.43,3.68],[101.06,5.35,-8.43,3.68],[duration+6,5.97,-7.97,5.2]])
   const thud=ease(100.88,100.922,now)-ease(100.922,101.13,now)
   return {cx:x,cy:y+.065*thud*sin(now*63),h:size,cold:.43+.26*(1-ease(88,99,now)),roll:0,yaw:0}
  }
  if(now>=raiseCue[0]&&now<raiseCue[1]){
   const focus=ease(raiseCue[0],raiseCue[0]+.54,now)*(1-ease(raiseCue[1]-.68,raiseCue[1],now))
   return {cx:cx-.97*focus,cy:cy-.51*focus,h:h-.95*focus,cold,roll,yaw}
  }
  if(now>=9&&now<16){
   const [x,y,size]=track(now,[[9,0,.84,4],[11,-3,2,6],[14,-.8,1,3.8],[16,.71,1.03,2.7]])
   return {cx:x,cy:y,h:size,roll:0,yaw:0,cold:0}
  }
  if(now>33&&now<40.8)return {cx:.09-.34*ease(35,35.7,now),cy:.83-.18*ease(35,35.7,now),h:2.42+.24*cos(now*1.09),cold,roll:0,yaw:0}
  return {cx:cx+impact*.057*sin(83*t),cy:cy+impact*.061*cos(71*t),h,cold,roll,yaw}
 }
 function contact(elapsed,flex){
  const now=storyTime(elapsed)
  const clock=choreography(now)
  fatherFeet(flex)
  motherFeet(flex)
  if(berries.visible&&(now<48.76||now>=49.93)){
   const jaw=pa.root.userData.bone('Jaw')
   const drop=ease(14.88,15.36,now)
   if(jaw&&drop<1){
    const beak=jaw.localToWorld(new T.Vector3())
    scene.worldToLocal(beak)
    berries.position.copy(beak).add(new T.Vector3(.13,-.154,.09)).lerp(new T.Vector3(-.72,.31,.21),drop)
   }else berries.position.set(-.72,.31,.21)
  }
  if(clock>=17.65&&clock<25.65)return battle.contact(clock,pa.root,stranger.root)
  const t=clock<17.65?clock:clock-8
  return t>21.4?grasp(t,stranger.root,ma.root):clash(t,pa.root,stranger.root,[17.08,18.96,20.63],accent)
 }
 const cast={baby,ma,pa,shadow:stranger}
 return {draw(elapsed){
  const shot=draw(elapsed)
  const now=storyTime(elapsed)
  // Two impulses: the first collision, then the aerial blow reaching the nest.
  const first=elapsed-47,second=elapsed-48.76
  const reaction=second>=0&&second<1.17
  const age=second>=0?second:first
  const weight=age>=0&&age<1.32?Math.exp(-2.65*age)*(1-ease(.95,1.32,age)):0
  const flex=-.096*weight*sin(19*age)
  shot.flex=flex
  if(reaction){
   battle.clear()
   Object.assign(shot,{cx:.19,cy:.68,h:4.35-.64*ease(0,1.17,second),roll:-.015,yaw:.08,cold:.84})
  }
  if(weight){
   const shake=weight*(reaction?.84:1)
   shot.cx+=shake*(.19*cos(49*age)+.075*sin(78*age))
   shot.cy+=shake*(.31*sin(43*age)+.11*cos(66*age))
   shot.roll+=shake*.053*sin(39*age)
   for(const bird of [baby,ma]){
    const root=bird.root,pose=root.userData.pose
    root.position.y+=(2.6+root.position.x)*sin(flex)
    pose.bank=(pose.bank||0)+flex*1.6
    pose.tilt-=.27*weight*sin(15*age)
    root.scale.y*=1-.15*weight*Math.max(0,sin(19*age))
    if(age<.19)pose.face='pain'
   }
   if(reaction){
    const hop=clamp((age-.075)/.43)
    baby.root.position.y+=.17*4*hop*(1-hop)
    berries.position.set(-.72,.31+1.88*sin(flex)+.28*4*hop*(1-hop),.21)
    leaves.forEach((m,i)=>{
     const u=age-.019*i
     m.visible=u>0
     m.position.set((i%2?1:-1)*(.65+i*.14+u*.87),.05+u*(2.2+i%5*.76)-5.3*u*u,.84+.18*sin(i))
     m.rotation.set(u*6+i,.4*sin(u*8+i),i+u*8)
    })
   }
  }
  for(const [name,start,length] of calls){
   const age=now-start
   if(age<-.04||age>length+.06)continue
   const pose=cast[name].root.userData.pose
   const open=ease(-.04,.045,age)*(1-ease(length*.55,length+.06,age))
   pose.cry=Math.max(pose.cry||0,open*(name==='baby'?.78:.94))
  }
  return shot
 },contact,clear(){fx.visible=false}}
}
