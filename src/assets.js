import {TextureLoader} from 'three'

// TextureLoader returns a placeholder immediately. Track completion across
// modules, including textures requested before the menu starts to load.
const loader=new TextureLoader()
const pending=[]
let loaded=0,failed=false
export function paintedTexture(url){
 let finish
 pending.push(new Promise(resolve=>{finish=resolve}))
 return loader.load(url,()=>{loaded++;finish()},undefined,()=>{failed=true;finish()})
}
export async function readyTextures(){
 await Promise.all(pending)
 if(failed||loaded!==pending.length)throw Error('Falha nas texturas do bosque')
}
