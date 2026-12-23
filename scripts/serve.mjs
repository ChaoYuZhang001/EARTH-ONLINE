import http from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import { fileURLToPath } from 'node:url'
import {resolve,extname,sep} from 'node:path'
const root=fileURLToPath(new URL('../dist/',import.meta.url))
const mime={'.js':'text/javascript; charset=UTF-8','.css':'text/css; charset=UTF-8','.html':'text/html; charset=UTF-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.woff':'font/woff','.webmanifest':'application/manifest+json'}
const port=Number(process.env.PORT||4173),host=process.env.HOST||'127.0.0.1'
const server=http.createServer((req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
    if(!file.startsWith(resolve(root)+sep)||!mime[extname(file)]||!statSync(file).isFile())throw Error()
    res.writeHead(200,{'Content-Type':mime[extname(file)],'Cache-Control':pathname.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache'})
    createReadStream(file).pipe(res)
  }catch{
    res.writeHead(404);res.end('Not found')
  }
})
server.listen(port,host,()=>console.log('Earth Online  http://'+host+':'+server.address().port+'/'))
