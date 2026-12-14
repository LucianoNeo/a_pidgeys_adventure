import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {build} from 'esbuild'
const b64=(path)=>read(path).toString('base64')
const draco='node_modules/three/examples/jsm/libs/draco/gltf/'
const party=[16,17,18,10,11,15,13,14,12,717].map(id=>b64('models/assets-main/models/opt/regular/'+id+'.glb'))
const define={PARTY_FILES:JSON.stringify(party),DRACO_WASM:JSON.stringify(b64(draco+'draco_decoder.wasm')),DRACO_WRAPPER:JSON.stringify(read(draco+'draco_wasm_wrapper.js','utf8'))}
const js=await build({define,entryPoints:['src/main.js'],bundle:true,write:false,minify:true,legalComments:'inline',loader:{'.png':'dataurl','.gif':'dataurl','.mp3':'dataurl','.wasm':'base64','.txt':'text'}})
let html=read('src/index.html','utf8').replace('/*STYLE*/',()=>read('src/style.css','utf8'))
html=html.replace('@version@',JSON.parse(read('package.json','utf8')).version)
for(const [font,weight] of [['berkshire-swash',400],['nunito',800]])
  html=html.replace('@'+font+'@', b64('node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+weight+'-normal.woff2'))
const licenses=read('models/assets-main/LICENSE','utf8')+'\n'+['three','@fontsource/berkshire-swash','@fontsource/nunito'].map(n=>read('node_modules/'+n+'/LICENSE','utf8')).join('\n')
write('index.html',html.replace('/*GAME*/',()=>js.outputFiles[0].text).replace('<!--LICENSES-->',()=>'<script type="text/plain">'+licenses+'</script>'))
