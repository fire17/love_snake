'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),rl=require('node:readline')
const {spawn}=require('node:child_process')
const secret=require('node:crypto').randomUUID()
const assets=path.join(__dirname,'../docs'),profile=path.join(__dirname,'realtalk.json')
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.wasm':'application/wasm','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'}
let session=null,root
function end(){
 const s=session;if(!s)return
 session=null
 if(s.child.stdin.writable)s.child.stdin.end('{"do":"mode","mode":"off"}\n')
 s.res.end()
 setTimeout(()=>{if(s.child.exitCode===null)s.child.kill()},3000).unref()
}
function start(res){
 if(session){res.writeHead(409);return res.end('End the existing voice session first.')}
 const child=spawn('realtalk',['engine','--profile',profile],{stdio:['pipe','pipe','ignore']})
 session={child,res}
 res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.flushHeaders()
 const stop=()=>{if(session?.child===child)end()}
 child.stdin.on('error',stop)
 child.on('error',()=>{res.write('{"is":"problem","fatal":true,"text":"Install RealTalk on this computer first."}\n');stop()})
 child.on('exit',stop);res.on('close',stop)
 let initial=true
 rl.createInterface({input:child.stdout}).on('line',line=>{
  if(session?.child!==child)return
  try{
   const data=JSON.parse(line)
   if(data.is==='ready'&&initial){
    initial=false
    child.stdin.write('{"do":"mode","mode":"talk"}\n')
   }
   if(['ready','asked','problem','tool','reply'].includes(data.is))res.write(line+'\n')
  }catch{stop()}
 })
}
const app=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY')
 function fail(code){res.writeHead(code);res.end('Unavailable')}
 if('http://'+req.headers.host!==root)return fail(403)
 const url=req.url.split('?')[0]
 if(req.method==='POST'){
  if(req.headers.origin!==root||req.headers['x-love']!==secret)return fail(403)
  if(url==='/talk')return start(res)
  if(url!=='/voice')return fail(404)
  try{
   let raw='';req.setEncoding('utf8')
   for await(const chunk of req){raw+=chunk;if(raw.length>200000)return fail(413)}
   const cmd=JSON.parse(raw)
   if(cmd.do==='off')end()
   else if(cmd.do==='result'&&session)session.child.stdin.write(JSON.stringify({do:'result',id:cmd.id,output:cmd.output})+'\n')
   else return fail(400)
   res.end('ok')
  }catch{fail(400)}
  return
 }
 if(req.method!=='GET'||!/^\/(?:vendor\/)?[a-z0-9.-]+$/i.test(url)||url.includes('..'))return fail(404)
 const file=path.join(assets,url),type=mime[path.extname(file)]
 if(!type)return fail(404)
 fs.readFile(file,(err,data)=>{
  if(err)return fail(404)
  res.writeHead(200,{'Content-Type':type});res.end(data)
 })
})
app.listen(0,'127.0.0.1',()=>{
 root='http://127.0.0.1:'+app.address().port
 const url=root+'/atlas.html?voice='+secret
 console.log('Love Atlas',url)
 if(process.platform==='darwin'&&!process.argv.includes('--no-open'))spawn('/usr/bin/open',[url])
})
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{end();app.close();app.closeAllConnections()})
