import * as T from 'three'
export const {sin,cos,PI}=Math
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
export function ease(a,b,x){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export function group(p,x=0,y=0,z=0){
 const g=new T.Group();p.add(g);g.position.set(x,y,z);return g
}
export function mesh(p,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);p.add(m);return m
}
export function canvas(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'),w,h);return el
}
export function tex(el){
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t
}
const brush=tex(canvas(512,512,(c,w,h)=>{
 let seed=13871
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 c.fillStyle='#dedede';c.fillRect(0,0,w,h)
 for(let i=0;i<15400;i++){
   c.fillStyle=random()>.5?'#ffffff54':'#93789324'
   c.beginPath();c.ellipse(random()*w,random()*h,1+random()*10,1+random()*2.1,-.47+random()*.4,0,PI*2);c.fill()
 }
}))
const paints=new Map()
export function paint(col){
 if(paints.has(col))return paints.get(col)
 const m=new T.ShaderMaterial({
  uniforms:{ink:{value:new T.Color(col)},brush:{value:brush}},
  vertexShader:`
   varying vec3 n;varying vec2 v;
   void main(){n=normalMatrix*normal;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   uniform vec3 ink;uniform sampler2D brush;varying vec3 n;varying vec2 v;
   void main(){
    vec3 N=normalize(n);
    float marks=texture2D(brush,v).r-.67;
    float wash=texture2D(brush,v*.31).r-.67;
    float sun=dot(N,normalize(vec3(.52,.84,.46)))+marks*.62+wash*.65;
    float k=smoothstep(-.55,.65,sun);
    vec3 lit=mix(vec3(.29,.34,.52),vec3(1.17,1.09,.98),k);
    float edge=smoothstep(.57,1.,dot(N,normalize(vec3(.54,.82,-.06))));
    vec3 c=ink*lit*(1.+.67*marks+.57*wash)+vec3(.028,.042,.065)*(1.-k)*.55;
    c=mix(c,vec3(1.,.82,.47),edge*.35);
    c+=vec3(.017,.052,.059)*(1.-k);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
 paints.set(col,m);return m
}
const ball=new T.SphereGeometry(1,32,22)
export function oval(p,col,x,y,z,w,h,d,a=0){
 const m=mesh(p,ball,col.isMaterial?col:paint(col),x,y,z)
 m.scale.set(w,h,d);m.rotation.z=a;return m
}
export function strand(p,col,pts,r,steps=14){
 const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
 return mesh(p,new T.TubeGeometry(curve,steps,r,6),col.isMaterial?col:paint(col))
}
const ink=new T.MeshBasicMaterial({color:0x101329})
const black=new T.MeshBasicMaterial({color:0x15152a})
const pearl=new T.MeshBasicMaterial({color:0xfffbed})
function bill(parent,col,y,h,lower){
 const g=new T.SphereGeometry(1,32,18),v=g.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),t=(1-x)*.48+.35
  v.setXYZ(i,x,(lower?Math.min(.06,v.getY(i)):Math.max(-.06,v.getY(i)))*t-.26*x*x,t*v.getZ(i))
 }
 g.computeVertexNormals()
 const m=mesh(parent,g,paint(col),.485,y,0);m.scale.set(.18,h,.132);return m
}
function ribbon(parent,z,dy){
 const g=new T.PlaneGeometry(1,1,20,1),v=g.attributes.position
 const m=mesh(parent,g,paint('#ec4431').clone(),-.27,.19,z)
 m.material.side=T.DoubleSide
 return t=>{
  for(let i=0;i<v.count;i++){
   const u=(i%21)/20,edge=i>20?-1:1
   v.setXYZ(i,-u*(.87+dy*.8)+edge*.03*u,dy*u+.085*sin(6*u-t*3)*u+.06*sin(7*u)+edge*.074*(1-.42*u),.04*sin(6*u))
  }
  v.needsUpdate=true;g.computeVertexNormals()
 }
}
// Model coordinates look along +X. A little yaw exposes both the breast and the side feathers.
export function bird(parent,who){
 const baby=who==='baby',mom=who==='mother',shade=who==='shadow'
 const [base,light,dark,deep,accent]=baby?['#22b7ce','#70ede6','#137aab','#24477d','#ffe690']:
 mom?['#ea5064','#ff9890','#ae3258','#692856','#ffe7ad']:['#4960a1','#779cdb','#374380','#282451','#ffb85a']
 const root=group(parent),pivot=group(root),torso=group(pivot,0,.5,0),head=group(torso,.09,.48,0)
 const eyes=[],wings=[],legs=[],tails=[],scarves=[]
 const cream='#fff1cf'
 oval(torso,base,0,0,0,.45,.43,.40,.35)
 oval(torso,cream,.135,-.018,0,.368,.398,.355,.23)
 for(let i=-1;i<=1;i++){
  const length=baby?.32:.58
  let m=oval(torso,i===0?dark:deep,-.31-length*.68,.01,i*.087,length,.095,.104,-.23)
  m.rotation.y=i*.21;tails.push(m)
 }
 for(let s of [1,-1]){
  const leg=group(pivot,0,.05,s*.161)
  const shin=oval(pivot,'#f5932f',0,.17,s*.161,.049,.166,.05)
  oval(leg,'#e07421',0,.008,0,.056,.06,.05)
  oval(leg,'#d77827',-.06,0,0,.095,.034,.036)
  for(let i=-1;i<=1;i++){
   const toe=oval(leg,'#ffb142',.089,0,i*.043,.151-.027*Math.abs(i),.048,.037)
   toe.rotation.y=i*-.36
  }
  legs.push({leg,shin})
  const w=group(torso,.028,.09,s*.30)
  oval(w,dark,-.18,-.045,.055*s,.314,.199,.098,.32)
  if(shade)oval(w,ink,-.5,.008,.06*s,.53,.33,.09)
  for(let i=0;i<(shade?7:4);i++){
   const f=group(w,-.16,-.05,s*.054)
   const reach=shade?.55+.095*sin(i*.49):.32
   oval(f,i%2?deep:dark,-reach*.76,0,0,reach,shade?.145:.079,.082)
   wings.push({f,w,i,s})
  }
  oval(w,base,-.118,.005,.109*s,.24,.161,.083,.15)
  for(let i=0;i<3;i++)oval(w,i===1?light:accent,-.24+.088*i,-.028-.036*sin(i*1.56),.184*s,.045,.021,.014,.58)
 }
 oval(head,base,0,0,0,.49,.438,.462)
 oval(head,cream,.163,-.082,0,.36,.314,.422)
 for(let s of [1,-1]){
  const e=group(head,.366,.004,s*.295)
  e.rotation.y=-s*.79
  oval(e,deep,0,.002,0,.049,.118,.097)
  oval(e,black,.018,.004,0,.052,.106,.087)
  oval(e,pearl,.067,.045,.016*s,.013,.032,.03)
  oval(e,pearl,.068,-.038,-.025*s,.009,.013,.015)
  eyes.push(e)
  const blush=oval(head,'#ffa076',.253,-.127,.393*s,.084,.044,.018,.05)
  blush.rotation.y=.48*s
  for(let j=0;j<3;j++)oval(head,j===1?light:base,-.29,-.115+j*.065,s*.28,.18,.055,.066,-.12+j*.24)
  oval(head,light,.294,.162,s*.303,.091,.026,.03,-.32)
 }
 bill(head,'#ffaf28',-.068,.101,false)
 const lower=bill(head,'#f47522',-.076,.07,true)
 for(let i=0;i<3;i++){
  const plume=oval(head,i===1?light:base,-.15+i*.095,.401+i*.016,(1-i)*.08,(baby?.18:.31)-.026*i,.069,.075,-.15-i*.28)
  plume.rotation.y=.18*(1-i)
 }
 if(baby){
  oval(torso,'#cf2526',.015,.197,0,.458,.108,.431,-.03)
  oval(torso,'#ff5032',.008,.237,0,.46,.088,.424,.05)
  oval(torso,'#fd5035',-.318,.21,.24,.121,.113,.108)
  scarves.push(ribbon(torso,.184,.11),ribbon(torso,.165,-.108))
 }
 if(shade){
  oval(head,ink,.49,-.057,0,.31,.118,.18,-.24)
  oval(head,ink,.733,-.18,0,.045,.123,.065,.27)
  root.traverse(m=>{if(m.isMesh)m.material=ink})
 }
 function pose(t,dir=1,flight=0,walk=0,tilt=0,look=0,hurt=0,yaw=.47,stride=18*t,call=0){
  root.userData.pose={dir,t,walk,flight,look,hurt,call,stride,motion:flight>.26?"fly":walk?"walk":"idle",tilt,yaw}
  const breath=sin(3.6*t+(mom?1:0)),step=sin(stride),sway=walk*cos(stride)
  pivot.rotation.y=-(yaw+.115*sway)*dir
  pivot.scale.x=dir
  torso.position.y=(baby?.657:.553)+.016*breath+walk*(.054+.062*cos(2*stride-.16))-.08*flight
  torso.position.z=.079*sway
  torso.rotation.x=-.145*sway
  torso.rotation.z=tilt-.132*walk-.38*hurt+.094*walk*sin(2*stride-.81)
  head.rotation.z=look+.046*sin(t*2.3)+.027*breath+.072*walk*sin(stride-.55)
  head.position.y=.48+.01*breath-.11*hurt
  lower.position.y=-.077-.031*Math.max(0,sin(13*t))**8-.088*call
  eyes.forEach(e=>e.scale.y=hurt>.5?.085:1-.94*Math.max(0,cos(t*1.96+(baby?1:3)))**128)
  // In stance the toes stay flat. The opposite foot swings up and rolls forward.
  legs.forEach(({leg,shin},i)=>{
   const sign=i?1:-1,lift=walk*Math.max(0,sign*cos(stride))
   const x=sign*step*.292*walk-.164*flight,y=.048+.194*lift+.184*flight
   leg.position.set(x,y,leg.position.z)
   leg.rotation.z=lift*(.55*sign*step-.19)-flight*.84
   const hipY=torso.position.y-.238,hipX=-.025+.048*walk
   shin.position.set((x+hipX)/2,(hipY+y)/2,leg.position.z)
   shin.scale.y=.032+Math.hypot(x-hipX,hipY-y)/2
   shin.rotation.z=Math.atan2(x-hipX,hipY-y)
  })
  tails.forEach((m,i)=>m.rotation.z=-.26+.11*breath+.14*i+.44*flight+.21*walk*sin(stride-.57))
  wings.forEach(({f,w,i,s})=>{
   const flap=.46+.77*sin(t*(shade?9:20))
   w.rotation.z=.21+breath*.045+hurt*(s>0?1.15:.44)-flight*flap+.24*walk*step*s
   w.rotation.y=(flight*(.58+.19*cos(t*11))+.028+.14*walk)*s
   w.scale.x=1+flight*(shade?1.00:.64)
   f.rotation.z=shade?-.52+i*.165:-.41+i*.25+flight*(-.33+i*.145)
  })
  scarves.forEach(fn=>fn(t))
 }
 return {root,pose,feet:legs.map(({leg})=>leg)}
}

