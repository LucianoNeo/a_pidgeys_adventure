import * as T from 'three'

// Two tileable fields. Pigment follows the bind pose, sunlight stays in the forest.
function field(count,leaf){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 let seed=8723
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 c.fillStyle=leaf?'#fff':'#808080';c.fillRect(0,0,512,512)
 if(leaf)c.filter='blur(5px)'
 for(let i=0;i<count;i++){
  const x=rnd()*512,y=rnd()*512
  const w=leaf?12+rnd()*49:2+23*rnd()**3,h=w*(leaf?.59:.12+.25*rnd())
  const a=leaf?rnd()*Math.PI:.64*Math.sin(x*.02454)+.77*rnd()-.32
  c.fillStyle=leaf?'rgba(0,0,0,.66)':rnd()<.5?'rgba(255,255,255,.28)':'rgba(0,0,0,.28)'
  for(let dx=-512;dx<=512;dx+=512)for(let dy=-512;dy<=512;dy+=512){
   if(x+dx<-w-15||x+dx>527+w||y+dy<-w-15||y+dy>527+w)continue
   c.beginPath();c.ellipse(x+dx,y+dy,w,h,a,0,Math.PI*2);c.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return {value:tex}
}
const shared={leavesMap:field(158,true),pigmentMap:field(16500,false),windOffset:{value:new T.Vector2()},chill:{value:0}}
const lightField=`
 uniform sampler2D leavesMap;
 uniform vec2 windOffset;
 uniform float chill;
 float canopy(vec3 p){
   vec2 uv=(p.xz-p.y*vec2(.57,.39))*.116+windOffset;
   float broad=texture2D(leavesMap,uv).r;
   float fine=texture2D(leavesMap,uv*2.74-windOffset*1.9).r;
   return smoothstep(.08,.88,broad*.77+fine*.38);
 }
`
const vertex=`
 varying vec3 grovePos;
 varying vec3 dryBrush;
`
// Tapered dry-brush scratches with a dusty bruise and a lifted feather edge.
// Coordinates are on the adult's undeformed mesh, before skinning.
const scuffs=`
uniform float injury;
vec3 scrape(vec3 color,vec2 uv,float angle,float noise){
 float c=cos(angle),s=sin(angle);
 vec2 p=mat2(c,-s,s,c)*uv;
 float dust=1.-smoothstep(.25,1.5,length(p*vec2(.8,1.18))+.38*noise);
 float dark=0.,edge=0.;
 for(int i=0;i<3;i++){
  float k=float(i)-1.;
  float x=p.x+.19*k;
  float y=p.y-.33*k+.062*sin(x*3.+k)+noise*.13;
  float width=(.1-.024*abs(k))*max(0.,1.-x*x-.23*abs(k));
  float aa=clamp(fwidth(y)*.54,.012,.09);
  float taper=smoothstep(.0,.035,width);
  dark=max(dark,taper*(1.-smoothstep(width-aa,width+aa,abs(y))));
  edge=max(edge,taper*(1.-smoothstep(.025,.07+aa,abs(y+width+.043))));
 }
 color=mix(color,color*vec3(.52,.31,.37),dust*.82);
 color=mix(color,vec3(.97,.68,.36),edge*.69);
 return mix(color,vec3(.092,.027,.022),dark*.97);
}
vec3 worn(vec3 color,vec3 p){
 float n=texture2D(pigmentMap,p.zy*3.4).r-.5;
 vec3 marked=color;
 #ifdef PLUMAGE
 marked=scrape(marked,(p.zy-vec2(.077,.61))/.17,-.64,n);
 marked=scrape(marked,(p.xz-vec2(-.76,.23))/.175,.89,n);
 #else
 marked=scrape(marked,(vec2(p.x+.32*p.z,p.y)-vec2(.043,.704))/.144,-.76,n);
 marked=scrape(marked,(p.zy-vec2(.375,.978))/.081,.55,n);
 #endif
 return mix(color,marked,injury*(1.-smoothstep(-.035,.09,p.x)));
}`
// Reuse the forest's cool shadows and sunlit foliage on the terrain only.
export function paintTerrain(material,scale, moss=false){
 material.defines={...material.defines,FOREST_WOOD:1}
 if(moss)material.defines.FOREST_MOSS=1
 paintSurface(material,scale)
}
export function paintSurface(m,scale=0,damage=null,insect=false){
 if(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial)return
 const painted=scale>0||m.isMeshLambertMaterial
 m.customProgramCacheKey=()=>insect?'insect'+painted:damage?'scuff'+m.name:painted?'pigment2':'dapple2'
 m.onBeforeCompile=shader=>{
  if(insect)shader.defines={...shader.defines,INSECT_FINISH:1}
  if(damage){
   shader.uniforms.injury=damage
   shader.fragmentShader=(m.name==='BodyB01'?'#define PLUMAGE\n':'')+scuffs+'\n'+shader.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\n diffuseColor.rgb=worn(diffuseColor.rgb,dryBrush);')
  }
  Object.assign(shader.uniforms,shared,{brushScale:{value:scale||.38}})
  shader.vertexShader=vertex+shader.vertexShader.replace('#include <project_vertex>',`
    grovePos=(modelMatrix*vec4(transformed,1.)).xyz;
    dryBrush=position;
    #include <project_vertex>`)
  shader.fragmentShader=vertex+lightField+'uniform sampler2D pigmentMap; uniform float brushScale;\n'+shader.fragmentShader
   .replace('#include <lights_fragment_begin>',`
     float gap=canopy(grovePos);
     #ifdef FOREST_WOOD
      float value=dot(diffuseColor.rgb,vec3(.213,.715,.072));
      #ifdef FOREST_MOSS
       vec3 moss=mix(vec3(.024,.105,.095),vec3(.22,.44,.155),smoothstep(.015,.24,value));
       moss=mix(moss,vec3(.82,.91,.36),smoothstep(.19,.6,value));
       diffuseColor.rgb=mix(diffuseColor.rgb,moss,.8);
      #else
       vec3 bark=vec3(.012,.048,.061)+value*vec3(.68,1.09,1.16);
       diffuseColor.rgb=mix(diffuseColor.rgb,bark,.71-.36*smoothstep(.16,.46,value));
      #endif
     #endif
     ${T.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,','directLight.color *= mix(.33,1.12,gap); RE_Direct( directLight,')}`)
   .replace('#include <opaque_fragment>',`
     ${painted?`
      #ifdef INSECT_FINISH
      vec3 q=dryBrush*brushScale;
      vec2 uv=vec2(q.x+.73*q.z,q.y-.45*q.z);
      float brush=texture2D(pigmentMap,uv).r-.5;
      float grain=texture2D(pigmentMap,uv.yx*3.8).r-.5;
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      float sunward=dot(n,normalize(vec3(.57,1.,.39)));
      float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.6);
      float wash=smoothstep(-.26,.6,sunward+.42*brush)*gap;
      vec3 gold=mix(vec3(1.,.73,.32),vec3(.52,.75,1.),chill);
      outgoingLight*=mix(vec3(.91,.98,1.08),vec3(1.09,1.04,.94),wash);
      outgoingLight*=1.+.51*brush+.17*grain;
      outgoingLight+=vec3(.012,.028,.039)*(1.-wash);
      outgoingLight+=gold*(.04*wash+.38*edge*(.2+.8*wash))*smoothstep(.01,.19,dot(diffuseColor.rgb,vec3(.333)));
      #else
      vec3 q=dryBrush*brushScale;
      vec2 uv=vec2(q.x+.73*q.z,q.y-.45*q.z);
      float brush=texture2D(pigmentMap,uv*.53).r-.5;
      float bloom=texture2D(pigmentMap,uv.yx*.147+brush*.014).r-.5;
      brush+=bloom*.73;
      float grain=texture2D(pigmentMap,uv.yx*1.84).r-.5;
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      float sunward=dot(n,normalize(vec3(.57,1.,.39)));
      float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.6);
      float wash=smoothstep(-.26,.6,sunward+.71*brush)*gap;
      vec3 gold=mix(vec3(1.,.73,.32),vec3(.52,.75,1.),chill);
      vec3 glaze=diffuseColor.rgb*mix(vec3(.43,.63,.76),vec3(1.34,1.16,.94),wash);
      outgoingLight=mix(outgoingLight,glaze,.23);
      outgoingLight*=mix(vec3(.91,.98,1.08),vec3(1.09,1.04,.94),wash);
      outgoingLight*=max(.53,1.+.86*brush+.29*grain);
      outgoingLight+=vec3(.016,.052,.067)*(1.-wash)*(.79+bloom);
      outgoingLight+=gold*(.084*smoothstep(.48,.88,wash+.37*brush)+.32*edge*(.2+.8*wash))*smoothstep(.01,.19,dot(diffuseColor.rgb,vec3(.333)));
      #ifdef LAMBERT
       float haze=smoothstep(1.6,8.,-grovePos.z);
       outgoingLight=mix(outgoingLight,vec3(.08,.255,.265),.54*haze);
       outgoingLight+=vec3(.085,.117,.047)*smoothstep(.12,.4,bloom+brush)*(.45+.55*gap);
      #endif
      #endif
     `:''}
     #include <opaque_fragment>`)
 }
}

// Integrate scattered light through two depth intervals. Opaque scene geometry
// occludes the rear volume, with only a thin veil between lens and actors.
export function sunbeams(scene){
 const layers=[[-1.55,5.8,.145],[1.5,1.58,.032]].map(([z,depth,amount])=>{
  const m=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{...shared,depthSpan:{value:depth},amount:{value:amount}},
   vertexShader:`varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:lightField+`
    varying vec3 p;
    uniform float depthSpan,amount;
    void main(){
     vec3 ray=normalize(p-cameraPosition);
     float scatter=0.;
     for(int i=0;i<6;i++){
      vec3 pt=p+ray*(float(i)+.5)*depthSpan/6.;
      float beam=canopy(pt);
      scatter+=beam*beam*beam;
     }
     vec3 tint=mix(vec3(1.,.83,.43),vec3(.5,.73,1.),chill);
     gl_FragColor=vec4(tint,amount*scatter/6.*(1.-chill*.55));
    }`
  })
  const plane=new T.Mesh(new T.PlaneGeometry(1,1),m)
  plane.position.z=z;scene.add(plane)
  return plane
 })
 return (t,x,y,h,cold)=>{
  shared.windOffset.value.set(.016*Math.sin(.61*t),.022*Math.sin(.44*t))
  shared.chill.value=cold
  for(const p of layers){p.position.set(x,y,p.position.z);p.scale.set(5*h,2.6*h,1)}
 }
}
