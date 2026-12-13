import {paintSurface} from './paint.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js'

// GLBs and the Draco decoder are self-contained, also when index.html uses file://.
const manager=new T.LoadingManager()
let missingTexture=false
manager.onError=()=>{missingTexture=true}
export function checkAssets(){
 if(missingTexture)throw Error('Falha nas texturas dos personagens')
}
manager.setURLModifier(url=>{
 if(!/^(blob:|data:)/.test(url))throw Error('Use um GLB com as texturas incorporadas.')
 return url
})
class EmbeddedDecoder extends DRACOLoader{
 async _loadLibrary(name){
  if(name.endsWith('.wasm'))return Uint8Array.from(atob(DRACO_WASM),c=>c.charCodeAt(0)).buffer
  return DRACO_WRAPPER
 }
}
const decoder=new EmbeddedDecoder(manager).setWorkerLimit(2)
export const loader=new GLTFLoader(manager).setDRACOLoader(decoder)
const names=['Pidgey','Pidgeotto','Pidgeot','Caterpie','Metapod','Beedrill','Weedle','Kakuna','Butterfree']
const heights=[1.68,1.56,1.56,.79,1.26,.93,.79,1.26,1.05]
const selected=new Map()
function remove(index){
 const old=selected.get(index)
 if(!old)return
 old.mixer.stopAllAction()
 old.node.removeFromParent()
 old.node.traverse(o=>{
  if(!o.isMesh)return
  o.geometry.dispose()
  for(const mat of [o.material].flat()){
   for(const prop of Object.values(mat))if(prop?.isTexture)prop.dispose()
   mat.dispose()
  }
 })
 old.hidden.forEach(o=>o.visible=true)
 selected.delete(index)
}
async function install(index,file,host){
 const data=await file.arrayBuffer()
 if(new DataView(data).getUint32(0,true)!==0x46546c67)throw Error('Escolha um modelo GLB.')
 const {scene,animations}=await loader.parseAsync(data,'')
 scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;for(const m of [o.material].flat())paintSurface(m,.85,null,index>=3&&index<=8)}if(o.isLight)o.visible=false})
 const box=new T.Box3().setFromObject(scene,true),size=box.getSize(new T.Vector3())
 if(!Number.isFinite(size.y)||size.y<.00001)throw Error('Modelo sem altura.')
 const scale=Math.min(heights[index]/size.y,(index<3?2.7:1.7)/Math.max(size.x,size.z))
 const node=new T.Group(),center=new T.Group()
 const origin=box.getCenter(new T.Vector3())
 if(index<3||index===3||index===6)origin.y=box.min.y
 center.position.copy(origin).multiplyScalar(-scale);center.scale.setScalar(scale)
 center.add(scene);node.add(center)
 remove(index)
 const hidden=host.children.filter(c=>c.visible&&!c.userData.keep)
 hidden.forEach(c=>c.visible=false)
 host.add(node)
 const mixer=new T.AnimationMixer(scene)
 const clips=animations.filter(c=>c.duration>0)
 const find=pattern=>clips.find(c=>pattern.test(c.name))
 const idle=find(/idle|wait|stand|rest/i)||clips[0]
 const moves={idle,walk:find(/run|walk|move/i)||idle,fly:find(/fly|flap|flight|hover/i)||idle}
 selected.set(index,{node,hidden,mixer,moves,file:file.name,angle:0})
}
export function animateLocal(host,dt,dir=1,motion='idle',bounce=0,tilt=0,yaw=.51,t=0){
 const model=host.userData.slot!==undefined&&selected.get(host.userData.slot)
 if(!model)return host.userData.rig?.(dt,dir,yaw,t)
 const {node,mixer,moves,angle}=model,clip=moves[motion]
 if(clip&&model.clip!==clip){
  model.action?.fadeOut(.16)
  model.action=mixer.clipAction(clip).reset().fadeIn(.16).play()
  model.clip=clip
 }
 mixer.update(dt)
 const slot=host.userData.slot
 node.rotation.set(0,(Math.PI/2-yaw)*dir+angle,tilt*dir,'ZXY')
 node.position.y=bounce-(slot===3||slot===6?.27:0)
}
export function editor(parent,hosts){
 hosts.forEach((g,i)=>g.userData.slot=i)
 parent.innerHTML='<label for="slot">Personagem</label><select id="slot"></select><input id="model" type="file" accept=".glb" hidden><button class="plain" id="openFile">Escolher arquivo GLB</button><span id="feedback" role="status"></span><div><button class="plain" id="rotate">Girar 90°</button><button class="plain" id="remove">Restaurar</button></div><small>Modelos locais ficam ativos até fechar ou recarregar o jogo.</small>'
 const $=id=>parent.querySelector('#'+id),slot=$('slot')
 names.forEach((n,i)=>slot.add(new Option(n,i)))
 const show=()=>{
  const data=selected.get(+slot.value)
  $('feedback').textContent=data?.file||'Modelo original do jogo'
  $('remove').disabled=$('rotate').disabled=!data
 }
 slot.onchange=show;show()
 $('openFile').onclick=()=>$('model').click()
 $('model').onchange=async e=>{
  const file=e.target.files[0],index=+slot.value
  if(!file)return
  e.target.value=''
  const msg=$('feedback')
  msg.textContent='Carregando…'
  slot.disabled=$('openFile').disabled=true
  try{await install(index,file,hosts[index]);show()}
  catch{msg.textContent='Não foi possível abrir. Use GLB com texturas incorporadas.'}
  finally{slot.disabled=$('openFile').disabled=false}
 }
 $('rotate').onclick=()=>{
  const model=selected.get(+slot.value);model.angle=(model.angle+Math.PI/2)%(Math.PI*2)
  $('feedback').textContent=model.file+' · '+Math.round(model.angle*180/Math.PI)+'°'
 }
 $('remove').onclick=()=>{remove(+slot.value);show()}
}
