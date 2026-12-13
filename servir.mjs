import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
const file=new URL('./index.html',import.meta.url)
createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)||!['/','/index.html'].includes(req.url.split('?')[0]))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':statSync(file).size,'Cache-Control':'no-store'})
 if(req.method==='HEAD')return res.end()
 createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}).listen(8099,'192.168.15.13')
