// Build the rules inspector from the same file lovec compiles. The second
// entry inlines changed shell files to work even under the v2 offline cache.
const fs=require('node:fs')
process.chdir(__dirname)
const read=file=>fs.readFileSync(file,'utf8')
const write=(file,s)=>fs.writeFileSync(file,s)
const rules=read('game/arena.blood')
write('docs/rules.js','const ruleText='+JSON.stringify(rules)+'\n')
let shell=read('atlas/classic.html').replace('<title>Love Snake</title>','<title>Love Snake · Live system</title>').replace('<body>','<body data-live>')
for(const file of ['app','paint','relay']){
 shell=shell.replace('<script src="'+file+'.js"></script>',()=>'<script>\n'+read('docs/'+file+'.js')+'</script>')
}
write('docs/system.html',shell)
if(process.argv[2]){
 const data=(file,type)=>'data:'+type+';base64,'+fs.readFileSync('docs/'+file).toString('base64')
 shell=shell.replace(/<link rel="manifest".*?>|<link rel="apple-touch-icon".*?>/g,'')
 .replace(/<link rel="stylesheet" href="(.*?)">/g,(_,p)=>'<style>'+read('docs/'+p)+'</style>')
 .replace(/<script src="(.*?)"><\/script>/g,(_,p)=>'<script>'+read('docs/'+p)+'</script>')
 .replace('url(vendor/space.woff2)','url('+data('vendor/space.woff2','font/woff2')+')')
 .replace('src="title.svg"','src="'+data('title.svg','image/svg+xml')+'"')
 .replace('href="mark.svg"','href="'+data('mark.svg','image/svg+xml')+'"')
 .replace("fetch('snake.wasm')","fetch('"+data('snake.wasm','application/wasm')+"')")
 .replace("!navigator.platform.startsWith('Mac')","true")
 .replace("href=\"Love-Snake-macOS-arm64.zip\"","href=\"https://love-snake.akeyo.io/Love-Snake-macOS-arm64.zip\"")
 write(process.argv[2],shell)
}
