import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720},recordVideo:{dir:'producao/cache',size:{width:1280,height:720}}})
 await p.setContent('<body style="background:black">')
 await p.goto(pathToFileURL('index.html').href)
 await p.locator('#paper').waitFor({state:'attached',timeout:60000})
 await p.waitForTimeout(1550)
 await p.screenshot({path:'teste/pincel.jpg'})
 await p.locator('#credits').waitFor({state:'detached',timeout:60000})
 await p.screenshot({path:'producao/cache/menu-real.png'})
 await p.waitForTimeout(1200)
 const v=p.video()
 await p.close()
 await v.saveAs('producao/cache/creditos.webm')
}finally{await b.close()}
