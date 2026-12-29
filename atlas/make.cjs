const fs=require('node:fs'),path=require('node:path')
const read=p=>fs.readFileSync(p,'utf8'),b64=p=>fs.readFileSync(p).toString('base64')
const dir=process.argv[2]||'../docs'
const file=name=>path.join(dir,name)
const projects={}
for(const id of ['snake','greenhouse','print']){
 const source=read(id+'.love')
 projects[id]={title:source.split('\n')[0].slice(7),source}
}
const code={}
for(const [name,src,fn] of [['LoveEngine','game/arena.blood','step'],['heading','game/arena.blood','turn'],['turn','game/arena.blood','turn'],['grow','game/arena.blood','grow'],['winner','game/arena.blood','winner'],['spawn','game/arena.blood','spawn'],['render','paint.js','render'],['packet','engine.js','packet'],['bot','engine.js','bot'],['unpack','app.js','accept'],['steer','app.js','steer']]){
 const text=read(src.includes('/')?'../'+src:file(src))
 const start=text.search(new RegExp('^(?:(?:priv|pub) fn|function) '+fn+'\\(','m'))
 if(start===-1)throw Error(name)
 const end=text.indexOf('\n}',start)+2
 code[name]={file:src,line:text.slice(0,start).split('\n').length,code:text.slice(start,end)}
}
Object.assign(projects.snake,{
 target:'snake',center:'LoveEngine',code,
 description:'Follow control signals into the Love engine, then out to the canvas and the room. Zoom into any station.',
 icons:{LoveEngine:'box',Steering:'user',Canvas:'screen',BotPilots:'bot',Room:'people',Broadcast:'relay',steer:'user',turn:'right',heading:'pin',grow:'spark',spawn:'people',winner:'eye',packet:'relay',render:'screen',unpack:'people',bot:'bot'},
 labels:{BotPilots:'Bot pilots',LoveEngine:'Love engine',heading:'Heading',winner:'Contacts',turn:'Movement',grow:'Eat & grow',spawn:'Respawn'},
 about:{LoveEngine:'The host runs one step per tick. It moves snakes, applies food, resolves simultaneous hits and counts down respawns. Guests receive snapshots.',Room:'In multiplayer the host receives steering from peers. This input is idle in solo play.',Broadcast:'The host encodes snapshots for players over WebRTC or the optional relay. Solo play stays local.'}
})
const html=read('index.html')
 .replace('@@CSS@@',()=>read('style.css').replace('@@FONT@@',b64('space.woff2')))
 .replace('@@DATA@@',()=>JSON.stringify({wasm:b64('flow.wasm'),projects}).replaceAll('<','\\u003c'))
 .replace('@@RUNTIME@@',()=>read('runtime.js'))
 .replace('@@MAIN@@',()=>read('atlas.js'))
fs.writeFileSync(file('atlas.html'),html)
fs.copyFileSync('link.js',file('link.js'))
