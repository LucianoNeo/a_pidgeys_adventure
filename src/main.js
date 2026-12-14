import {paintMenu,paintScene} from './paintMenu.js'
import {finale,captions,endTime} from './finale.js'
import {gustEffects,createDream,beat} from './gust.js'
import * as T from 'three'
import {bird,clamp,ease,sin,cos,canvas,oval} from './models.js'
import {createForest} from './forest.js'
import {installParty} from './party.js'
import {readyTextures} from './assets.js'
import {checkAssets,animateLocal} from './local.js'
import {createFilm,duration} from './film.js'
import {createInsects} from './insects.js'
import loadingAnimation from '../arte/pidgey-loading.gif'
import {startMenuMusic,motionAudio,volumes,applyVolume,syncOpening,nearby,enable,mute,music,scoreStatus,lament,sound,intro,playback} from './audio.js'
import {player as p,enemies,enemyPose,landingDuration,flightTime,gustCooldown,platforms,last,restart,advance,hitDuration,crown,bank,fragile,log,fork} from './logic.js'
const $=id=>document.getElementById(id)
const game=$('game'),keys=new Set(),touch=matchMedia('(pointer:coarse)').matches
const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,100)
let idle=0,contact,render,forest,ratio=1.78,state='title',dialog='',time=0,elapsed=0,previous=0,cold=0,cx=0,cy=0,h=5.5,finish=0
$('loadingPidgey').src=loadingAnimation
const stage=new T.Group();scene.add(stage)
const baby=bird(stage,'baby'),ma=bird(stage,'mother'),pa=bird(stage,'father'),stranger=bird(stage,'shadow')
const film=createFilm(stage,baby,ma,pa,stranger),insects=createInsects(scene)
const effects=gustEffects(scene),dream=createDream()
const endingScene=finale(scene)
const down=new T.Group()
scene.add(down)
const tufts=Array.from({length:9},(_,i)=>oval(down,i%2?'#edbe79':'#fff5d1',0,0,0,.11,.03,.012))
function scatter(a){
 const {x,y,side}=p.impact
 down.visible=true
 tufts.forEach((m,i)=>{
  const k=2.4*i,dist=(.71+.19*i)*(1-Math.exp(-3*a))
  m.position.set(x+side*dist*(cos(k)+.38),y+dist*(.83+.66*sin(k))-3.6*a*a,.68+.35*cos(k))
  m.rotation.set(k+a*9,0,k+5*a)
  m.scale.set(.102,.034,.015).multiplyScalar(1-ease(.34,.72,a))
 })
}
for(const a of [baby,ma,pa,stranger])a.root.traverse(m=>{if(m.isMesh)m.castShadow=true})
const k=t=>'<kbd>'+t+'</kbd>'
$('gustHint').innerHTML=(touch?'Toque no ícone de vento':'Pressione '+k('X'))+' para derrubar inimigos e quebrar galhos.'
function updateGust(){
 const visible=state==='play'&&p.unlocked&&p.hearts>0
 const button=$('gust')
 button.hidden=!visible
 $('learned').hidden=!visible||p.clock-p.arrival>5
 if(!visible)return
 const ready=!p.cooldown&&!p.hurt&&!p.fall
 button.classList.toggle('ready',ready)
 button.setAttribute('aria-disabled',String(!ready))
 button.title=ready?'GUST disponível':'GUST indisponível'
 button.style.setProperty('--charge',(1-p.cooldown/gustCooldown)*360+'deg')
}
let tipValue=''
function tip(text=''){
 const el=$('tip')
 if(tipValue===text)return
 tipValue=text
 el.classList.remove('arrive')
 if(text){
  el.replaceChildren()
  el.append(document.createRange().createContextualFragment(text))
  el.animate([{opacity:0,transform:'translate(-50%,.7cqh)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:220,easing:'ease-out'})
 }else el.replaceChildren()
}
function resize(){
 let w=game.clientWidth,v=game.clientHeight
 ratio=w/v;render.setPixelRatio(Math.min(1.65,devicePixelRatio,2160/w))
 render.setSize(w,v)
 if(dialog)render.render(stage.parent,camera)
}
function change(next,carry=false){
 endingScene.reset();$('chapter').style.opacity=0
 scene.add(stage);game.classList.remove('dream','finishing');paintScene(0)
 stage.position.set(next==="film"?-5:0,next==="film"?9:0,0)
 if(dialog&&dialog!=='audio'||state==='title'&&next==='film')sound('menuClose')
 game.dataset.state=state=next
 idle=elapsed=finish=0;clearInput();dialog='';$('modal').hidden=true;tip()
 restart();showHearts();lament(false);$('modal').classList.remove('defeat')
 film.clear();if(!carry)playback(next==='film')
 if(next==='film')enable()
 if(next==='play'){if(mixer.open)dialog='audio';cx=.97;cy=1.03;h=5.2;cold=.43}
 if(next==='title'){cx=cy=cold=0;h=5.5}
}
function showHearts(){
 const hud=$('counter')
 hud.setAttribute('aria-label',p.hearts+' de 3 corações')
 Array.from(hud.children).forEach((el,i)=>el.classList.toggle('empty',i>=p.hearts))
}
function modal(kind){
 if(!dialog)sound('menuOpen')
 dialog=kind;clearInput()
 for(const btn of document.querySelectorAll('.pressed'))btn.classList.remove('pressed')
 const help=kind==='help'
 $('kicker').textContent=help?'A Pidgey’s Adventure':'Bosque da Aurora'
 document.querySelector('h2').textContent=help?'Controles':'Pausa'
 const controls=touch?
  '<div>Andar <span>Arraste o analógico</span></div><div>Pular <span>Toque na pena</span></div><div>Bater as asas <span>Toque outra vez no ar</span></div>':
  '<div>Andar <span>'+k('A')+' '+k('D')+'　ou　'+k('←')+' '+k('→')+'</span></div><div>Pular <span>'+k('Espaço')+'</span></div><div>Bater as asas no ar <span>'+k('Espaço')+' de novo</span></div><div>Pausar ou retomar '+k('Esc')+'</div>'
 $('desc').innerHTML=controls+'<div>GUST '+(touch?'· Botão de vento':k('X'))+' após a lembrança</div>'
 $('resume').textContent=help?'Voltar':'Continuar'
 $('again').hidden=help;$('home').hidden=help;$('modal').hidden=false
 if(kind==='gameover'){
  $('modal').classList.add('defeat')
  $('kicker').textContent='Bosque da Aurora'
  document.querySelector('h2').textContent='Game Over'
  $('desc').textContent='Até as pequenas asas precisam descansar.'
  $('resume').textContent='Tentar novamente'
  $('again').hidden=true
  lament(true)
 }
 $('resume').focus({preventScroll:true})
}
function close(){
 if(dialog==='gameover'){change('play');return}
 sound('menuClose')
 dialog='';$('modal').hidden=true
}
function icon(id,name,label){
 $(id).querySelector('use').setAttribute('href','#'+name)
 $(id).title=label;$(id).setAttribute('aria-label',label)
}
$('start').onclick=()=>change('film')
$('help').onclick=()=>modal('help')
$('stop').onclick=()=>modal('pause')
function skipScene(){
 if(state==='film')change('play')
}
$('skip').onclick=skipScene
$('again').onclick=()=>change('play')
$('resume').onclick=close
$('home').onclick=()=>change('title')
const mixer=$('mixer')
function displayVolume(silent){
 icon('audio',silent?'mute':'sound','Ajustar áudio')
 $('silence').textContent=silent?'Ativar som':'Silenciar tudo'
 $('silence').setAttribute('aria-pressed',String(silent))
}
for(const slider of mixer.querySelectorAll('input')){
 const key=slider.dataset.channel
 slider.value=volumes[key]
 const show=()=>slider.previousElementSibling.value=slider.value+'%'
 show()
 slider.oninput=()=>{volumes[key]=slider.valueAsNumber;show();applyVolume()}
 slider.onchange=()=>{if(key==='effects')sound('jump')}
}
displayVolume(applyVolume())
$('audio').onclick=()=>{
 enable()
 clearInput()
 if(state==='play')dialog='audio'
 mixer.showModal()
 sound('menuOpen')
}
$('silence').onclick=()=>displayVolume(mute())
$('mixClose').onclick=()=>mixer.close()
mixer.onclose=()=>{sound('menuClose');if(dialog==='audio')dialog=''}
$('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
document.onfullscreenchange=()=>document.fullscreenElement?icon('full','shrink','Sair da tela cheia'):icon('full','expand','Tela cheia')
if(!document.fullscreenEnabled)$('full').hidden=true
document.addEventListener('click',e=>{if(e.target.closest('button'))e.target.closest('button').blur()})
function jump(){if(state==='play'&&!dialog&&!p.lesson)p.buffer=.132}
addEventListener('keydown',e=>{
 const key=e.code
 if(mixer.open||e.repeat||!forest||game.inert)return
 if(key==='Escape'||key==='KeyP'){
  if(dialog){if(dialog!=='gameover')close()}
  else if(state==='film'&&key==='Escape')skipScene()
  else if(state==='play')modal('pause')
  return
 }
 if(dialog)return
 if(key==='Enter'&&state==='title'&&document.activeElement.tagName!=='BUTTON'){change('film');return}
 if(state!=='play')return
 if(key==='KeyX'&&p.unlocked)p.request=true
 if(['Space','KeyW','ArrowUp','ArrowLeft','ArrowRight','KeyA','KeyD'].includes(key)){
  e.preventDefault()
  if(['Space','KeyW','ArrowUp'].includes(key))jump()
  keys.add(key)
 }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{clearInput();if(state==='play'&&!dialog)modal('pause')})
for(const [id,key] of [['fly','Space'],['gust','KeyX']]){
 const b=$(id)
 b.onpointerdown=e=>{if(id==='gust'&&b.getAttribute('aria-disabled')==='true')return;b.setPointerCapture(e.pointerId);keys.add(key);b.classList.add('pressed');if(id==='fly')jump();if(id==='gust'&&p.unlocked&&!dialog)p.request=true}
 b.onlostpointercapture=()=>{keys.delete(key);b.classList.remove('pressed')}
}
const stick=$('stick')
let finger=null,stickAxis=0
function centerStick(){
 finger=null
 stickAxis=0
 stick.classList.remove('active')
 stick.firstElementChild.style.transform=''
}
function clearInput(){
 keys.clear()
 centerStick()
}
function dragStick(e){
 if(e.pointerId!==finger)return
 const rect=stick.getBoundingClientRect()
 const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
 const radius=rect.width*.28
 const scale=radius/Math.max(radius,Math.hypot(dx,dy))
 stick.firstElementChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)'
 const amount=Math.abs(dx*scale)/radius
 stickAxis=Math.sign(dx)*clamp((amount-.15)/.7)
}
stick.onpointerdown=e=>{
 if(finger!==null||dialog)return
 finger=e.pointerId
 stick.setPointerCapture(finger)
 stick.classList.add('active')
 dragStick(e)
}
stick.onpointermove=dragStick
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(e.pointerId===finger)centerStick()
}
function axis(){
 if(stickAxis)return stickAxis
 return Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
}
function event(kind){
 sound(kind==='fall'&&p.checkpoint?'splash':kind)
 if(kind==='memory'||kind==='learned')clearInput()
 if(kind==='fall'||kind==='hurt'||kind==='checkpoint')showHearts()
 if(kind==='hurt'){
  game.classList.remove('impact');void game.offsetWidth;game.classList.add('impact')
  setTimeout(()=>game.classList.remove('impact'),320)
 }
 if(kind==='gameover'){tip();modal('gameover')}
 if(kind==='win'){
  state=game.dataset.state='ending';finish=0;tip()

 }
}
function place(actor,x,y,z,s,...pose){
 actor.root.position.set(x,y,z);actor.root.scale.setScalar(s)
 actor.pose(time,...pose)
}
const mix=T.MathUtils.lerp
function gameplay(dt){
 cold=.43*(1-ease(0,3.1,elapsed))
 const axisNow=axis(),wasFalling=p.fall
 for(let left=dt;left>0&&state==='play';left-=1/120)advance(Math.min(left,1/120),axisNow,event)
 if(state!=='play')return
 if(wasFalling&&!p.fall&&p.checkpoint){cx=p.x+2;cy=p.y+1.38}
 const scale=.81
 const age=hitDuration-p.hurt
 const recoil=ease(.015,.15,age)*(1-ease(.19,.53,age))
 const recover=ease(0,.25,p.hurt)
 // Absorb the fall through the legs, then let the head and tail settle later.
 const landed=p.ground&&!p.hurt&&p.land>0
 const phase=landed?landingDuration-p.land:landingDuration
 const force=.35+.65*ease(2,15,p.landingSpeed)
 const brace=p.hurt?0:p.ground?(1-ease(0,.092,phase)):ease(2,8,-p.vy)
 const bend=force*ease(0,.086,phase)*(1-ease(.086,.233,phase))
 const spring=force*ease(.148,.238,phase)*(1-ease(.238,landingDuration,phase))
 const nod=force*ease(.035,.126,phase)*(1-ease(.126,.28,phase))
 const squash=p.hurt?sin(p.land/.14*Math.PI):bend
 const tilt=p.hurt?(p.impact.overhead?-.55:.91)*recoil-.28*squash:clamp(p.vy*.03,-.34,.25)+.29*brace-.22*bend+.055*spring
 const wings=p.hurt?.56*ease(.04,.12,age)*(1-ease(.33,.53,age)):p.ground?.54*(1-ease(.036,.205,phase)):p.wing>0?1:.38+.16*brace
 const walk=p.ground&&!p.hurt?Math.abs(p.vx)/5.45*ease(.04,.18,phase):0
 place(baby,p.x,p.y,.15,scale,p.dir,wings,walk,tilt,-.16*nod+.08*spring,.48*recover,.54+.33*recover,p.stride)
 if(brace||landed){
  const pose=baby.root.userData.pose
  Object.assign(pose,{braceFeet:brace,knee:bend,tailLift:.31*nod-.11*spring,
   gustFlap:mix(sin(time*19),.63-.91*ease(.012,.18,phase),landed?1:brace)})
 }
 if(p.hurt){
  scatter(age)
  Object.assign(baby.root.userData.pose,{face:age<.29||p.land?'pain':age<.72?'tired':null,
   bank:p.impact.side*(.47*recoil+.19*recover*sin(16*age)),kick:recoil,cry:(1-ease(.17,.42,age))+.29*squash})
 }
 baby.root.scale.y=scale*(1-(p.hurt?.16:.135)*squash+.037*spring-.15*(1-ease(.033,.11,age)))
 const rest=p.rest>0?ease(0,.43,p.rest)*ease(0,.52,2.65-p.rest):0
 if(p.rest){
  const q=baby.root.userData.pose
  const age=2.65-p.rest
  const hop=p.waking?0:sin(Math.PI*ease(0,.59,age))*Math.min(1,Math.abs(p.restX-platforms[bank].x))
  const tuck=ease(.42,.98,age)*ease(.06,.66,p.rest)
  const curl=tuck*ease(.65,1.17,age)*ease(.34,.85,p.rest)
  const breath=sin((age-1)*5)
  q.walk=0;q.stride=0;q.flight=0
  q.face=curl>.38?'joy':null
  q.knee=.72*hop+.94*tuck
  q.preen=.56*curl
  q.tilt=-.11*tuck;q.look=-.14*tuck-.15*hop
  q.bank=curl*(.08+.022*breath)
  baby.root.scale.y*=1-tuck*(.22-.022*breath)
  baby.root.position.y+=.24*hop-.065*tuck
 }
 if(p.gust&&!p.hurt){
  baby.root.userData.pose.dir=p.gust.dir
  beat(baby,p.gust.t-.19)
 }
 baby.root.visible=!p.fall
 const z=ease(0,1.63,elapsed)
 const descending=p.index>=crown&&p.index<bank
 const next=platforms[Math.min(last,p.index+1)]
 const target=platforms[p.index]
 const focus=descending?Math.min(p.y+.16,target.y-.53):platforms[p.index].y+1.38+clamp((p.y-platforms[p.index].y)*.18,-.38,.51)
 const ahead=p.index===fork.index-1?0:descending?clamp((next.x-p.x)*.49,-3.3,3.3):mix(.97,2.32,z)
 cx=mix(cx,p.x+ahead*(1-rest),1-Math.exp(-5.45*dt))
 cy=mix(cy,focus-.49*rest,1-Math.exp(-4.32*dt))
 const zoom=ease(0,.17,age)*(1-ease(.38,.88,age))
 const height=p.index===fork.index-1?11.55:descending?10.62:p.index>=bank?8.44:mix(5.2,7.61,z)
 h=mix(h,height-1.71*zoom-4.46*rest,1-Math.exp(-5.9*dt))
 cx-=zoom*.97*(1-Math.exp(-5.45*dt))
 if(state!=='play')return
 const tap=touch?'Toque na pena':k('Espaço')
 if(!p.hearts||p.lesson||p.intercept)tip()
 else if(p.hurt)tip('Cuidado com os insetos!')
 else if(p.fall)tip(p.checkpoint?'De volta ao ninho…':'De volta ao último galho…')
 else if(target===fragile)tip('O galho está cedendo! Pule para a direita →')
 else if(p.index===fork.index-1)tip('↙  Escolha um dos dois galhos  ↘')
 else if(p.alternate)tip('↙  Volte para a esquerda')
 else if(descending)tip((p.index===crown?'Uma pena da mamãe lá embaixo!  ':next===fragile?'Folhas secas… cuidado!  ':'Siga a pena  ')+(next.x>target.x?'↘':'↙'))
 else if(p.notice>0)tip('Ponto de descanso')
 else if(p.index===bank)tip('A correnteza levou a pena! Atravesse pelas pedras.')
 else if(next===log)tip('Espere o tronco se aproximar e pule')
 else if(target===log)tip('Deixe o tronco levar você até a próxima pedra')
 else if(p.index===last-1)tip('Espere o Beedrill subir. Pule e bata as asas no alto.')
 else if(p.open)tip('Siga os galhos quebrados →')
 else if(p.unlocked)tip('Mire nos galhos e use GUST →')
 else if(p.index===last)tip('Alcance a pena na margem →')
 else if(p.index===0&&p.x<1.02)tip((touch?'Arraste o analógico':k('A')+' '+k('D')+' ou '+k('←')+' '+k('→'))+' para andar　 ·　 '+tap+' para pular')
 else if(p.index===0)tip(tap+' para pular')
 else if((p.index===2||p.index===5)&&p.x<platforms[p.index].x+.4)tip(p.index===2?'Pule sobre o Caterpie':'Pule sobre o Weedle')
 else if(p.index===3||p.index===7)tip((p.index===3?'Metapod':'Kakuna')+' acima! Use o salto simples')
 else if(p.index===8)tip('Espere a Butterfree passar e bata as asas no salto')
 else if(p.index===2)tip((touch?'Toque na pena de novo':k('Espaço')+' de novo')+' no ar para bater as asas')

 else tip()
}
function scoreCue(){
 if(dialog==='pause'||dialog==='help')return 'pause'
 if(state==='title')return 'menu'
 if(state==='ending')return finish<11?'dream':finish>=12.6&&finish<23.65?'narration':'climb'
 if(p.intercept)return 'danger'
 if(p.lesson||p.rest)return 'dream'
 if(p.hurt||p.fall||p.gust||p.crack&&!fragile.broken||enemies.some(e=>{
  if(e.stun)return false
  const a=enemyPose(e,p.clock)
  return Math.abs(a.x-p.x)<5.4&&Math.abs(a.y-p.y)<5.9
 }))return 'danger'
 return p.index>=bank?'creek':p.index>=crown?'descent':'woods'
}
function frame(ms){
 if(previous&&game.inert){requestAnimationFrame(frame);return}
 const raw=previous?Math.max((ms-previous)/1000,0):0,dt=Math.min(raw,.115)
 previous=ms
 let roll=0,yaw=0,pitch=0,flex=0
 if(!dialog){
  down.visible=false
  const previousFinish=finish
  time+=dt;elapsed+=state==='film'?raw:dt
  if(state==='film'&&elapsed>=duration)change('play',true)
  ma.root.visible=pa.root.visible=state==='film';stranger.root.visible=false;baby.root.visible=true
  if(state==='title'){
   place(baby,2.09,-1.043,.39,1.22,-1,0,0,0,.105+.066*sin(time*.98),0,.70)
  }else if(state==='film'){
   if(elapsed>=94.88&&elapsed-raw<94.88)sound('firstLanding')
   if(elapsed>=48.76&&elapsed-raw<48.76)sound('branchShock')
   const cut=film.draw(elapsed)
   flex=cut.flex
   ;({cx,cy,h,cold,roll,yaw}=cut)
   cx-=5;cy+=9
   const proneShot=ease(62.8,63.4,elapsed)*(1-ease(65.8,66.8,elapsed))
   cx-=.38*proneShot;h+=1.16*proneShot;cy-=.75*proneShot
   pitch=.085+.049*cos(elapsed*.58)+.086*ease(44.5,duration,elapsed)+.42*proneShot
   const pursuit=ease(66.6,67.92,elapsed)*(1-ease(68.8,69.58,elapsed))
   cy+=.88*pursuit
   h+=1.38*pursuit
   syncOpening(elapsed)
  }else if(state==='ending'){
   finish=Math.min(endTime,finish+raw)
   if(finish>=endTime){
    change('title')
    $('chapter').animate([{opacity:1},{opacity:0}],{duration:650})
    requestAnimationFrame(frame)
    return
   }
  }else{
   gameplay(dt)
   if(p.impact)roll=p.impact.side*.038*sin(52*(hitDuration-p.hurt))*(1-ease(.04,.28,hitDuration-p.hurt))
   pitch=p.index>=bank?.305:.205+.045*sin(cx*.29)
   yaw=(-.132+.064*sin(.21*cx))*ease(0,1.9,elapsed)
  }
  if(state==='play'&&p.open){
   const since=p.clock-p.openedAt
   roll+=.026*sin(54*since)*(1-ease(0,.32,since))
  }
  effects(state==='play'||state==='ending')
  updateGust()
  const t=10-p.lesson,asleep=t>1&&t<9
  const ending=state==='ending',gorge=ending&&finish>=11
  const world=asleep?dream.sky:gorge?endingScene.sky:scene
  if(stage.parent!==world)world.add(stage)
  game.classList.toggle('dream',!!p.lesson||!!p.intercept)
  if(state==='film'){
   if(elapsed<2)paintScene(elapsed,[0],1.36)
   else paintScene(elapsed,[9,16,33,40.8,69.68],.66)
  }else if(p.lesson)paintScene(t,[1,9],.79)
  else if(ending)paintScene(finish,[11],1.38)
  else paintScene(0)
  if(p.lesson){
   $('curtain').style.opacity=0
   $('line').textContent=''
   $('line').style.opacity=0
   if(asleep){
    dream.draw(t,place,ma,baby)
    const follow=ease(3.95,5.25,t),child=ease(5.4,6.95,t)
    const response=ease(7.32,8.04,t),returning=ease(8.1,8.98,t)
    const wave=sin(Math.PI*ease(4.35,5.39,t))+sin(Math.PI*ease(7.32,8.32,t))
    cx=-.32-.29*ease(2.4,3.78,t)+1.04*follow+.33*child+.69*response-1.6*returning
    cy=.93+.35*wave+.17*follow-.18*child
    h=3.61+.94*wave+.46*follow-.75*child+.52*returning
    pitch=.15-.16*wave;yaw=.33*cos(.57*t)+.16*child
    roll=-.032*wave
   }else{
    const near=ease(0,.86,t)
    cx=mix(cx,p.x+.64,near);cy=mix(cy,p.y+.86,near);h=mix(h,4.5,near)
    baby.root.userData.pose.face='joy'
   }
  }
  if(p.intercept){
   const r=1-p.intercept/flightTime,bee=enemyPose(enemies[2],p.clock)
   const follow=ease(0,.19,r)*(1-ease(.64,.99,r))
   const face=ease(.45,.66,r)
   cx=mix(p.x+.64,bee.x,follow)+1.38*ease(.73,1,r)
   cy=mix(p.y+.86,bee.y-.29,follow)+.52*ease(.7,1,r)
   h=4.5+2.35*follow+1.63*ease(.65,1,r)
   pitch=.305-.16*follow
   const q=baby.root.userData.pose
   q.heading=1.05-2.15*ease(0,.18,r)+2.15*face
   q.look=.58*follow+.17*face
   q.face='focus'
   q.tilt=-.18*sin(r*Math.PI)
  }
  if(ending){
   const view=endingScene.draw(finish,previousFinish,ratio,place,baby)
   ;({cx,cy,h,yaw,pitch}=view)
   const cue=captions.find(([a,b])=>finish>=a&&finish<b)
   $('curtain').style.opacity=0
   $('line').textContent=cue?.[2]??''
   $('line').style.opacity=cue?ease(cue[0],cue[0]+.25,finish)*(1-ease(cue[1]-.2,cue[1],finish)):0
   game.classList.toggle('finishing',finish>=23.55)
   $('chapter').style.opacity=ease(23.55,24.35,finish)
   $('chapter').firstElementChild.style.opacity=ease(24.32,24.97,finish)*(1-ease(26.17,26.95,finish))
  }
  if(state==='title'||state==='play'&&!p.lesson&&!p.intercept&&!p.rest&&!p.gust&&p.ground&&!p.hurt&&!p.land&&Math.abs(p.vx)<.01&&!axis()){
   idle+=dt;baby.root.userData.pose.idle=idle
  }else idle=0
  insects(state==='play'||state==='ending',p,dt)
  for(const a of [baby,ma,pa,stranger])if(a.root.visible){
   const {dir,motion,tilt,yaw}=a.root.userData.pose
   animateLocal(a.root,dt,dir,motion,motion==='walk'?.062*(1+cos(2*p.stride)):0,tilt,yaw,a.root.userData.pose.t??time)
  }
  contact=state==='film'?film.contact(elapsed,flex):null
  const viewH=h*Math.max(1,(state==='title'?1.67:1.65)/ratio)
  const distance=state==='title'?16:6.7+h*.48
  if(asleep||gorge)stage.updateMatrixWorld(true)
  else forest(time,cx,cy,viewH,state==='title',baby.root.getWorldPosition(new T.Vector3()),baby.root.scale.x,distance,pitch,yaw,state==='film',cold,flex)
  camera.aspect=ratio;camera.fov=2*Math.atan(viewH/(distance*2))*180/Math.PI
  camera.position.set(cx+distance*sin(yaw)*cos(pitch),cy+distance*sin(pitch),distance*cos(yaw)*cos(pitch))
  camera.lookAt(cx,cy,0);camera.rotateZ(roll);camera.updateProjectionMatrix()
  $('wash').style.opacity=cold*.66

  if(location.hash!=='#teste'||!window.pularDesenho)render.render(stage.parent,camera)
 }
 motionAudio(state==='play'&&!dialog&&p.hearts&&!p.fall, p,platforms[last].item,fragile,dt,time)
 nearby(state==='play'&&!dialog&&!p.lesson&&p.hearts&&!p.fall,p,enemies,insects.hosts)
 if(state!=='film'&&(intro.paused||intro.currentTime>=100)){
  const water=state==='ending'?1+.35*ease(6,13,finish):p.lesson||state==='title'?0:ease(26,37,-cy)
  music(time,cold,water,scoreCue(),state==='ending')
 }
 requestAnimationFrame(frame)
}
// Build the watercolor wash once, with uneven bristle ends and pigment pooling.
function paintStart(){
 const paper=canvas(1000,290,(c,w,h)=>{
  let seed=2026
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pigment=c.createLinearGradient(0,45,0,245)
  pigment.addColorStop(0,'#f6ba56');pigment.addColorStop(.43,'#ffe9a9');pigment.addColorStop(.72,'#ffd378');pigment.addColorStop(1,'#da8c36')
  // Sweep individual tufts along the same arc. Pressure lifts toward the tip.
  for(let i=0;i<1750;i++){
   const v=2*rand()-1,edge=Math.abs(v)
   const x0=90-42*v+25*edge*edge+17*Math.sin(v*17)+rand()*37-(i%9?0:rand()*85)
   const x1=929-58*v-64*edge*edge+23*Math.cos(14*v)+rand()*51
   const dry=i%11===0,offset=dry?(v>0?1:-1)*rand()*25:0
   c.beginPath()
   for(let j=0;j<=64;j++){
    const x=x0+(x1-x0)*j/64,u=x/1000
    const center=207-208*u+168*u*u-110*u**7
    const pressure=(66+18*Math.sin(u*4)+9*Math.sin(11*u+v))*(1-.87*u**6)
    const y=center+v*pressure+offset+2*Math.sin(u*41+v*18)+rand()*2
    c.lineTo(x,y)
   }
   c.lineWidth=dry?1+rand()*2:2+rand()*6
   c.strokeStyle=dry?'#ffdb87':pigment
   c.globalAlpha=dry?.23:.21
   c.stroke()
  }
  c.globalCompositeOperation='source-atop'
  for(let i=0;i<26000;i++){
   const r=i<400?rand()*42:rand()*2.8
   c.fillStyle=i%2?'#fffbdc':'#bc6221';c.globalAlpha=rand()*(i<400?.066:.18)
   c.beginPath();c.arc(rand()*w,rand()*h,r,0,Math.PI*2);c.fill()
  }
  c.globalCompositeOperation='source-over'
  for(let i=0;i<32;i++){
   const left=i%2
   c.globalAlpha=.35+rand()*.54;c.fillStyle='#ffdc89'
   c.beginPath();c.arc(left?12+rand()*94:876+rand()*109,left?117+rand()*142:42+rand()*120,1+rand()**3*6,0,Math.PI*2);c.fill()
  }
 })
 const wash='url('+paper.toDataURL()+')'
 for(const id of ['start','resume','mixClose'])$(id).style.setProperty('--wash',wash)
}
const credits=$('credits')
const creditText=credits.firstElementChild
const fade=(el,from,to,duration)=>el.animate([{opacity:from},{opacity:to}],{duration,easing:'ease-in-out',fill:'forwards'}).finished
const creditIntro=document.fonts.load('32px Story').catch(()=>{}).then(async()=>{
 await fade(creditText,0,1,950)
 await new Promise(resolve=>setTimeout(resolve,1550))
 await fade(creditText,1,0,900)
 await fade($('notice'),0,1,720)
 await new Promise(resolve=>setTimeout(resolve,5400))
})
async function init(){
 // A suspended context starts on the first user gesture in autoplay-restricted browsers.
 enable()
 const unlock=()=>enable()
 addEventListener('pointerdown',unlock,{once:true,capture:true})
 addEventListener('keydown',unlock,{once:true,capture:true})
 paintStart()
 render=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap
 $('world').append(render.domElement)
 $('grain').style.backgroundImage='url('+canvas(155,155,(c,w,h)=>{
  for(let i=0;i<w*h;i++){c.fillStyle=Math.random()<.5?'white':'black';c.fillRect(i%w,i/w|0,1,1)}
 }).toDataURL()+')'
 resize();addEventListener('resize',resize)
 const hosts=[baby.root,ma.root,pa.root,...insects.hosts,stranger.root]
 const loading=$('load')
 await installParty(hosts,()=>{})
 checkAssets()
 forest=await createForest(scene,platforms,baby)
 await Promise.all([readyTextures(),document.fonts.ready])
 change('title')
 if(render.getContext().isContextLost())throw Error('WebGL indisponível')
 await render.compileAsync(scene,camera)
 for(const host of hosts)host.traverse(m=>{
  if(m.isMesh&&m.material?.map)render.initTexture(m.material.map)
 })
 if(render.getContext().isContextLost())throw Error('WebGL indisponível')
 loading.hidden=true
 frame(performance.now())
 await creditIntro
 await fade($('notice'),1,0,800)
 await paintMenu(game,credits,startMenuMusic)
 credits.remove();game.inert=false
 if(location.hash==='#teste')window.statusJogo=()=>({state,dialog,elapsed,finish,scoreStatus:scoreStatus(),...p,walk:baby.root.userData.pose?.walk,cold,contact,wings:hosts.slice(0,3).map(h=>h.userData.open),eyes:hosts.slice(0,3).map(h=>h.userData.eye),dex:hosts.map(h=>h.userData.dex),caption:$('line').textContent,track:!intro.paused,ma:ma.root.visible,pa:pa.root.visible,shadow:stranger.root.visible,platforms:platforms.map(({x,y,w,kind})=>({x,y,w,kind}))})
}
init().catch(e=>{
 console.error(e)
 game.inert=true
 const panel=$('load')
 panel.hidden=false
 panel.firstElementChild.textContent='Não foi possível carregar o bosque.'
 $('retry').hidden=false
 $('retry').onclick=()=>location.reload()
})
