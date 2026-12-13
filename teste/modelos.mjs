import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'

// Build a self-contained compressed tetrahedron as a known, local fixture.
function fixture(){
 const api={module:{exports:{}},exports:{},console,setTimeout,clearTimeout}
 runInNewContext(readFileSync('node_modules/three/examples/jsm/libs/draco/gltf/draco_encoder.js','utf8'),api)
 const D=api.module.exports(),builder=new D.MeshBuilder(),m=new D.Mesh(),e=new D.Encoder(),data=new D.DracoInt8Array()
 builder.AddFacesToMesh(m,4,new Uint32Array([0,2,1,0,1,3,2,0,3,1,2,3]))
 const attr=builder.AddFloatAttributeToMesh(m,D.POSITION,4,3,new Float32Array([0,1,0,-1,0,0,1,0,0,0,0,1]))
 const n=e.EncodeMeshToDracoBuffer(m,data)
 const bytes=Buffer.alloc(Math.ceil(n/4)*4)
 for(let i=0;i<n;i++)bytes[i]=data.GetValue(i)
 const ext='KHR_draco_mesh_compression'
 const obj={asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{mode:4,indices:1,attributes:{POSITION:0},extensions:{[ext]:{bufferView:0,attributes:{POSITION:attr}}}}]}],extensionsUsed:[ext],extensionsRequired:[ext],buffers:[{byteLength:bytes.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:n}],accessors:[{componentType:5126,type:'VEC3',count:4,min:[-1,0,0],max:[1,1,1]},{componentType:5123,type:'SCALAR',count:12}]}
 const json=JSON.stringify(obj),chunk=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4))
 const ints=(...args)=>Buffer.from(new Uint32Array(args).buffer)
 return Buffer.concat([ints(0x46546c67,2,28+chunk.length+bytes.length,chunk.length,0x4e4f534a),chunk,ints(bytes.length,0x004e4942),bytes])
}
const buffer=fixture()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:896,height:504}})
 page.on('console',m=>console.log(m.text().slice(0,110)))
 page.on('pageerror',e=>console.log(e))
 await page.goto(pathToFileURL('index.html').href)
 await page.click('#models')
 await page.screenshot({path:'teste/modelos.jpg'})
 for(const i of [0,4]){
  await page.selectOption('#slot',String(i))
  await page.setInputFiles('#model',{name:'Teste.glb',mimeType:'model/gltf-binary',buffer})
  await page.waitForFunction(()=>!document.querySelector('#slot').disabled)
  assert.equal(await page.innerText('#feedback'),'Teste.glb')
  await page.click('#rotate')
  await page.click('#resume')
  await page.click('#models')
  await page.selectOption('#slot',String(i))
  await page.click('#remove')
  assert.equal(await page.innerText('#feedback'),'Modelo original do jogo')
 }
 console.log('OK importar Draco GLB, girar, restaurar filhote e casulo')
}finally{await browser.close()}
