import {riverRoute} from './rota.mjs'
import { chromium } from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try {
 const mobile=process.argv.includes('mobile')
 const page=await browser.newPage({hasTouch:mobile,viewport:mobile?{width:844,height:390}:{width:1200,height:675}})
 let errors=[]
 page.on('pageerror',e=>{errors.push(String(e));console.log('ERROR',e)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
 await page.addInitScript(()=>{
   const queue=[]
   window.requestAnimationFrame=f=>queue.push(f)
   let t
   window.tick=(dt)=>{t??=performance.now();t+=dt;queue.splice(0).forEach(f=>f(t));return window.statusJogo()}
 })
 await page.goto(pathToFileURL('index.html').href+'#teste')
 await page.waitForFunction(()=>window.statusJogo!=null,undefined,{polling:100,timeout:90000})
 const tick=async(ms=100)=>page.evaluate(dt=>window.tick(dt),ms)
 const fast=process.argv.includes('rapido')
 if(fast)await page.evaluate(()=>window.pularDesenho=true)
 const shot=async name=>{
  if(fast)await page.evaluate(()=>{window.pularDesenho=false;window.tick(0);window.pularDesenho=true})
  await page.screenshot({path:'teste/'+name+'.jpg',quality:92})
 }
 const click=async id=>page.locator('#'+id).evaluate(b=>b.click())
 assert.deepEqual((await tick()).dex,[16,17,18,10,11,15,13,14,12,717]);assert.equal((await tick()).wings[0],false);await shot('capa')
 if(process.argv.includes('mix')){
  await click('audio')
  for(const [key,value] of [['music',37],['effects',62],['voice',83]]){
   await page.locator('[data-channel='+key+']').fill(String(value))
  }
  await click('silence')
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('pidgey.audio'))),{music:37,effects:62,voice:83,muted:true})
  await click('silence')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#mixer',{state:'hidden'})
 }
 if(process.argv.includes('idle')){
  for(let n=3;n<=103;n++){
   const state=await tick(100)
   if(n===42||n===62||n===99){
    assert.equal(state.wings[0],n===62)
    await shot('idle'+n)
   }
  }
 }
 await click('start')
 await tick(1800);await shot("aurora")
 if(mobile){
  await click('skip');await tick()
  await click('audio')
  assert.equal((await tick()).dialog,'audio')
  const done=await page.locator('#mixClose').boundingBox();assert.ok(done.y+done.height<=390)
  await click('mixClose')
  await page.waitForFunction(()=>!window.statusJogo().dialog,undefined,{polling:100})
  const client=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const center=async(id,name)=>{const b=await page.locator(name).boundingBox();return {id,x:b.x+b.width/2,y:b.y+b.height/2}}
  const a=await center(1,'#stick'),jump=await center(2,'#fly')
  for(const [selector,min] of [['#stick',100],['#fly',65],['#stop',44]]){
   const b=await page.locator(selector).boundingBox()
   assert.ok(b.width>=min&&b.height>=min,selector)
  }
  const right={...a,x:a.x+34}
  await send('touchStart',a)
  assert.equal((await tick()).vx,0)
  await send('touchMove',{...a,x:a.x+12})
  let p=await tick()
  assert.ok(p.vx>0&&p.vx<5.45&&p.dir===1)
  await send('touchMove',right);await tick()
  await send('touchStart',right,jump)
  p=await tick()
  assert.ok(p.vy>0&&p.vx>5)
  await send('touchEnd')
  for(let i=0;i<12;i++)p=await tick()
  assert.equal(p.vx,0)
  await send('touchStart',{...a,x:a.x-30})
  assert.ok((await tick()).vx<0)
  await send('touchCancel')
  await tick();assert.equal((await tick()).vx,0)
  assert.deepEqual(errors,[])
  console.log('OK analógico, velocidade, salto simultâneo, soltura e cancelamento')
 }
 else if(process.argv.includes('capa'))process.exitCode=0
 else {
  let p
  let last=1.8
  for(const [t,name] of [[6.4,'ninho'],[9.2,'borda'],[12,'frutas'],[14.75,'fruto'],[15.7,'canto'],[19.5,'abrigo'],[23.5,'resposta'],[28,'familia'],[34.58,'ouve'],[35.3,'susto'],[36.1,'medo'],[39.38,'alerta'],[42.34,'sombra'],[47.06,'ataque'],[48.51,'duelo'],[48.84,'tremor'],[49.01,'rebote'],[49.68,'folhas'],[50.62,'energia'],[51.28,'raio'],[51.45,'impacto'],[52.8,'golpePai'],[53.4,'quedaPai'],[53.92,'deitado'],[56.87,'baixo'],[57.5,'mergulho'],[57.91,'erguido'],[58.001,'garras'],[58.35,'aperto'],[59.12,'resistencia'],[61,'rapto'],[63.7,'repouso'],[64.5,'pai'],[65.05,'ergue'],[77,'escuta'],[88.96,'espreita'],[90.78,'abismo'],[92.6,'altura'],[94.42,'descida'],[94.82,'freia'],[94.98,'choque'],[95.35,'volta']]){
   p=await tick(1000*(t-last));last=t
   if(name==='sombra'){assert.ok(p.shadow&&p.cold>.85);assert.ok(p.caption.includes('sombra'))}
   if(['medo','abismo'].includes(name))assert.equal(p.eyes[0],8)
   if(name==='choque')assert.equal(p.eyes[0],4)
   if(name==='volta')assert.ok(!p.pa&&!p.ma&&!p.shadow)
   if(['garras','aperto','resistencia','rapto'].includes(name)){
    console.log(name,p.contact)
    assert.ok(Math.max(...p.contact.grip)<.14)
   }
   if(name==='duelo')assert.ok(Math.abs(p.contact.gap-.23)<.01)
   if(name==='garras')assert.ok(p.eyes.filter(frame=>frame===4).length>=2)
   if(name==='raio')assert.ok(p.contact.beam&&!p.contact.hit)
   if(name==='impacto')assert.ok(p.contact.beam&&p.contact.hit)
   if(name==='golpePai')assert.ok(!p.contact.beam&&p.contact.hit)
   if(name==='resistencia')assert.equal(p.wings[1],true)
   await shot(name)
  }
  assert.equal(p.state,'film')
  for(let i=0;i<24;i++)p=await tick()
  assert.equal(p.state,'play');assert.ok(!p.ma&&!p.pa&&!p.shadow)
  await shot('fase');console.log('Transição OK',p.elapsed)
  if(process.argv.includes('pouso')){
   await page.keyboard.press('Space')
   for(let i=0;i<7;i++)p=await tick(100)
   await shot('freio')
   for(let i=0;i<15&&!p.ground;i++)p=await tick(10)
   assert.ok(p.ground&&p.landingSpeed>8&&p.wings[0])
   await shot('contato')
   p=await tick(85);await shot('flexao')
   p=await tick(105);await shot('recolhe')
   p=await tick(100);p=await tick(70)
   assert.ok(!p.land&&!p.wings[0]&&p.ground)
   await shot('equilibrio')
  }
  if(process.argv.includes('intro')){await browser.close();process.exit(0)}
  assert.equal(p.hearts,3)
  await page.keyboard.down('ArrowRight')
  for(let n=0;n<75&&p.dialog!=='gameover';n++){
   p=await tick()
   assert.equal(p.hearts,3-p.falls)
  }
  await page.keyboard.up('ArrowRight')
  assert.equal(p.dialog,'gameover')
  assert.deepEqual(p.scoreStatus,{cue:'loss',players:7})
  assert.equal(await page.locator('#counter .empty').count(),3)
  await page.waitForTimeout(850)
  assert.equal(await page.locator('#resume').evaluate(b=>getComputedStyle(b).outlineStyle),'none')
  await shot('gameover')
  await click('resume')
  p=await tick()
  assert.equal(p.hearts,3)
  await page.keyboard.down('ArrowRight')
  for(let i=0;i<20&&p.falls===0;i++)p=await tick()
  await page.keyboard.up('ArrowRight')
  for(let i=0;i<9;i++)p=await tick()
  assert.equal(p.falls,1);assert.equal(p.x,0)
  await page.keyboard.press('Escape')
  assert.equal((await tick()).dialog,'pause')
  await page.keyboard.press('Escape')
  await page.keyboard.down('KeyD')
  let air=0,jumping=false,flapped=false,current=0
  const drive=riverRoute(),heard=new Set()
  let axis=1
  let sawRest=false,sawMotherLesson=false,sawGust=false,sawBarrier=false
  for(let i=0;i<1150&&p.state==='play';i++){
   heard.add(p.scoreStatus.cue)
   const a=p.platforms[p.index],b=p.platforms[p.index+1]
   if(p.ground&&p.index!==current){
    console.log('Galho',p.index+1,p.x.toFixed(2),'vidas',p.hearts)
    current=p.index
    if(current===2)await shot('asas')
    if(current===9)await shot('pista')
    if([10,11,12,13,14,15,16,17,18,19,20,21,23,25,29,30].includes(current))await shot('trecho'+current)
   }
   if(p.index>=10){
    if(p.rest>0)assert.equal(p.walk,0,'Passos durante o descanso no ninho')
    if(p.rest>.45&&p.rest<=.55)await shot('despertar')
    if(p.rest>1.45&&p.rest<=1.55)await shot('cascata')
    if(p.rest>1.15&&p.rest<1.35&&!sawRest){
     assert.equal(p.hearts,3);await shot('descanso');sawRest=true
    }
    const act=drive(p,.1)
    if(p.intercept){
     assert.ok(!p.unlocked&&!p.gust)
     if(p.intercept>1.67&&p.intercept<=1.77)await shot('intercepta')
    }
    if(p.lesson>0){
     assert.equal(p.caption,'')
     const motherWindow=p.lesson<9&&p.lesson>1
     assert.equal(p.ma,motherWindow,'mãe visível somente entre 9 e 1 segundos restantes')
     if(motherWindow)sawMotherLesson=true
     assert.ok(!p.unlocked&&!p.open)
     if(fast&&p.lesson>8.85&&p.lesson<9)await page.evaluate(()=>{window.pularDesenho=false;window.tick(0);window.pularDesenho=true})
     if(p.lesson>8.55&&p.lesson<=8.65){
      assert.ok(await page.isVisible('#scenePaper'))
      await shot('pinturaSonho')
     }
     if(p.lesson>7&&p.lesson<=7.1)await shot('lembranca')
     if(p.lesson>5.65&&p.lesson<=5.75)await shot('preparo')
     if(p.lesson>5.25&&p.lesson<=5.35)await shot('impulso')
     if(p.lesson>5&&p.lesson<=5.1)await shot('sonho')
     if(p.lesson>2&&p.lesson<=2.1)await shot('aprendizado')
    }
    if(act.gust){
     assert.ok(await page.isVisible('#gust.ready'))
     assert.match(await page.innerText('#learned'),/Pidgey aprendeu GUST!/)
     assert.match(await page.innerText('#gustHint'),/X/)
     for(let n=0;n<9;n++)p=await tick(100)
     await shot('gust')
     await page.keyboard.press('KeyX')
    }
    if(axis!==act.axis){
     if(axis)await page.keyboard.up(axis===1?'KeyD':'KeyA')
     axis=act.axis
     if(axis)await page.keyboard.down(axis===1?'KeyD':'KeyA')
    }
    if(act.jump)await page.keyboard.press('Space')
    p=await tick(100)
    if(p.gust?.t>.23&&p.gust.t<.34)await shot('rajada')
    if(p.gust?.t>.48&&p.gust.t<.54)await shot('impactoRajada')
    if(p.gust)assert.equal(await page.getAttribute('#gust','aria-disabled'),'true')
    sawGust ||= !!p.gust
    sawBarrier ||= !!p.open
    assert.equal(p.falls,1,'queda em '+p.index);assert.equal(p.hits,0,'golpe em '+p.index)
    continue
   }
   if(p.ground){jumping=flapped=false;air=0}
   if(p.ground&&b&&(p.x>=a.x+a.w/2-.52||a.w>8&&p.x>=a.x-2.21&&p.x<a.x)){
    await page.keyboard.press('Space');jumping=p.x>a.x
   }else if(jumping&&!p.ground&&!flapped&&air>=.34&&b.x-b.w/2-(a.x+a.w/2)>3.05){
    await page.keyboard.press('Space');flapped=true
   }
   p=await tick(60);if(jumping)air+=.06
   if(current===3&&air>.2&&air<.26)await shot('casulo')
   if(current===4&&air>.44&&air<.49)await shot('voo')
   if(current===5&&p.x>38.65&&p.x<39.01)await shot('andar')
   if(current===8&&air>.44&&air<.49)await shot('borboleta')
   assert.equal(p.hits,0,'Contato em '+p.x)
   assert.equal(p.falls,1,'Queda inesperada em '+p.index+' x='+p.x)
  }
  for(const theme of ['woods','danger','descent','creek','dream'])assert.ok(heard.has(theme),theme)
  assert.ok(sawMotherLesson,'aula da mãe observada')
  assert.ok(sawGust,'Rajada de Vento disparada')
  assert.ok(sawBarrier,'passagem aberta pela rajada')
  await page.keyboard.up('KeyD')
  assert.equal(p.state,'ending')
  assert.equal(await page.isVisible('#skip'),false)
  await page.keyboard.press('Escape')
  assert.equal(p.caption,'','sonho sem legenda')
  for(let i=1;i<=280;i++){
   p=await tick(100)
   if(i===22)await shot('ilha')
   if(i===50)await shot('pena')
   if(i===85)await shot('marcas')
   if(i===108&&fast)await page.evaluate(()=>window.pularDesenho=false)
   if(i===115&&fast)await page.evaluate(()=>window.pularDesenho=true)
   if(i===117){
    assert.ok(await page.isVisible('#scenePaper'))
    await shot('pinturaCachoeira')
   }
   if(i===125)await shot('mirante')
   if(i===150)assert.ok(p.caption.includes('Pidgey'),'narração aos 15 segundos')
   if(i===160){assert.equal(p.scoreStatus.cue,'narration');await shot('vista')}
   if(i===250){assert.equal(await page.textContent('#chapter'),'Continua...');await shot('continua')}
  }
  await shot('final')
  assert.equal(p.state,'title');assert.equal(p.dialog,'');assert.equal(p.hearts,3);assert.ok(sawRest)
  await click('start');await tick()
  await page.keyboard.press('Escape');p=await tick()
  assert.equal(p.state,'play')
  assert.equal(errors.length,0)
  console.log('OK: transição automática, queda, pausa, 32 saltos, 6 insetos, 3 corações e Game Over, pista, reinício, pular cena')
 }
} finally {await browser.close()}



