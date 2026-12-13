import * as T from 'three'
import {ease} from './models.js'

const point=joint=>joint.getWorldPosition(new T.Vector3())
const mid=(a,b)=>a.clone().lerp(b,.5)
const up=new T.Vector3(.068,.146,0)

// The ankle, knee and hip rotate toward the shoulder. Work in world space
// because the two rigs have different rest axes, scales and facing directions.
function reach(toe,goal,weight){
 for(let pass=0;pass<4;pass++){
  let joint=toe.parent
  for(let k=0;k<3;k++,joint=joint.parent){
   const pivot=point(joint)
   const a=point(toe).sub(pivot).normalize(),b=goal.clone().sub(pivot).normalize()
   const turn=new T.Quaternion().setFromUnitVectors(a,b)
   const parent=joint.parent.getWorldQuaternion(new T.Quaternion())
   const local=parent.clone().invert().multiply(turn).multiply(parent)
   joint.quaternion.premultiply(new T.Quaternion().slerp(local,weight*.56))
  }
 }
}
export function grasp(t,shadow,mother){
 const w=ease(21.9,22.54,t)
 if(!w||!shadow.visible||!shadow.userData.bone('LToe')||!mother.userData.bone('LArm'))return
 const toes=['LToe','RToe'].map(shadow.userData.bone)
 const targets=['RArm','LArm'].map(n=>point(mother.userData.bone(n)).add(up))
 const center=mid(...targets)
 const delta=center.clone().sub(mid(...toes.map(point)))
 // Keep the last few centimetres of descent until the percussion cue.
 delta.y+=Math.max(0,22.54-t)*1.35
 shadow.position.addScaledVector(delta,w)
 if(t>=22.54){
  toes.forEach((toe,i)=>reach(toe,targets[i],1))
  return {grip:toes.map((toe,i)=>point(toe).distanceTo(targets[i]))}
 }
}

export function clash(t,pa,foe,beats,burst){
 const at=beats.find(s=>t>=s-.21&&t<=s+.27)
 if(!at)return
 const a=pa.userData.bone('Jaw'),b=foe.userData.bone('UpperJaw')
 if(!a||!b)return
 const dt=t-at
 const lock=ease(-.21,0,dt)*(1-ease(.055,.27,dt))
 const left=point(a),right=point(b),center=mid(left,right)
 // Preserve the visible tips on both sides of the impact.
 const axis=point(foe.userData.bone('Head')).sub(point(pa.userData.bone('Head'))).normalize()
 pa.parent.worldToLocal(center)
 const delta=right.sub(left).addScaledVector(axis,-.23)
 pa.position.addScaledVector(delta,.5*lock)
 foe.position.addScaledVector(delta,-.5*lock)
 if(dt>=0){
  const blend=1-ease(.06,.25,dt)
  burst.position.x+=(center.x-burst.position.x)*blend
  burst.position.y+=(center.y-burst.position.y)*blend
 }
 return {gap:point(a).distanceTo(point(b)),beat:at}
}
