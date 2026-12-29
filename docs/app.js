'use strict'
const $=id=>document.getElementById(id)
const paths={
 expand:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14',
 dice:'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM8 8H8.1M12 12H12.1M16 16H16.1',
 users:'M9 12A4 4 0 1 0 9 4A4 4 0 1 0 9 12M2 20V18Q2 14 9 14T16 18V20M16 4Q22 8 16 12M18 14Q22 15 22 19',
 arrow:'M5 12H19M13 6L19 12L13 18',left:'M19 12H5M11 6L5 12L11 18',
 link:'M10 14L14 10M9 7L12 4A5.5 5.5 0 0 1 20 12L17 15M15 17L12 20A5.5 5.5 0 0 1 4 12L7 9',
 play:'M6 4L20 12L6 20Z',boost:'M14 2L4 14H11L10 22L20 10H13Z'
}
const icon=(name,size=19)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" stroke="currentColor" fill="'+(['play','boost'].includes(name)?'currentColor':'none')+'" stroke-width="'+(name==='dice'?2.8:2.3)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
const nicknames=['Mochi','Wiggle','Luma','Orbit','Pickle','Nori','Pepper','Ziggy','Boba','Roo','Nova','Pico','Kiki','Fig','Miso','Mango','Socks','Cosmo']
const randomName=()=>nicknames[Math.floor(Math.random()*nicknames.length)]+Math.floor(10+Math.random()*90)
const clean=x=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,16):''
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeRoom=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>alphabet[v%32]).join('')
function readCode(s){
 const part=s.split(/#room=|\?room=|#|room\//i).at(-1).replace(/[-\s]/g,'').toUpperCase()
 return /^[A-HJ-NP-Z2-9]{8}$/.test(part)?part:''
}
const showCode=s=>s.slice(0,4)+'-'+s.slice(4)
const origin='https://love-snake.akeyo.io/'
const shareURL=()=>origin+'#room='+code
const prefix='love-snake-26a-'
const stored=()=>{try{return JSON.parse(localStorage.getItem('love-snake.profile')||'{}')||{}}catch{return {}}}
const profile=stored()
$('appLink').hidden=native||!navigator.platform.startsWith('Mac')
let fillBots=true,relay=null,fallbackTimer,usingRelay=false
const forceRelay=new URLSearchParams(location.search).get('transport')==='relay'
let color=Number.isInteger(profile.color)&&colors[profile.color]?profile.color:0
let best=Number.isInteger(profile.best)?profile.best:0
$('nickname').value=clean(profile.name)||randomName()
function save(){try{localStorage.setItem('love-snake.profile',JSON.stringify({color,name:clean($('nickname').value),best}))}catch{}}
var scopeView
let trace=null
let mode='menu',code='',self=0,owner=null,conn=null,local=null,peers=new Map(),roster=[],serial=0,simTimer,liveSince=0,lastFrame=0,lastDraw=0,lastUI=0,old=null,snap=null
let aim=-1,press=false,held=new Set(),finger=null,lastInput=0,waiting=null,busy=false,actions=[],timer,toastTime,connectionTime=0,lastDeath=0,stepCount=0,didGuide=false,joining=false
const prefersCalm=matchMedia('(prefers-reduced-motion: reduce)').matches
function toast(str){
 clearTimeout(toastTime);$('toast').textContent=str;$('toast').hidden=false;toastTime=setTimeout(()=>$('toast').hidden=true,2800)
}
function modal(title,html){
 $('title').textContent=title;$('detail').innerHTML=html;if(!$('panel').open)$('panel').showModal()
 held.clear();press=false
}
function closePanel(){$('panel').close()}
function setSkin(i){
 color=i;document.documentElement.style.setProperty('--skin',colors[i]);$('swatches').hidden=true
 $('swatches').querySelectorAll('button').forEach((b,j)=>b.className=j===i?'chosen':'')
}
$('swatches').innerHTML=colors.map((v,i)=>'<button type="button" aria-label="Color '+(i+1)+'" style="background:'+v+'"></button>').join('')
$('swatches').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>setSkin(i))
setSkin(color)
$('skin').onclick=()=>$('swatches').hidden=!$('swatches').hidden
$('shuffle').innerHTML=icon('dice',23);$('shuffle').onclick=()=>$('nickname').value=randomName()
$('expand').innerHTML=icon('expand',20)
$('expand').onclick=async()=>{try{if(native){await bridge.postMessage({op:'fullscreen'});return}if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Use your browser’s full-screen control.')}}
$('help').onclick=()=>modal('How to play','<p><b>Steer</b> with your mouse, arrow keys or WASD. On a phone, drag anywhere to turn.</p><p><b>Boost</b> with space, a held mouse button or the lightning button. Let go to recharge.</p><p>Collect sparks and grow. Make other snakes hit your trail. Your own trail is safe. Head-on collisions burst both snakes. You bounce off walls and respawn after a crash.</p><p><b>Rooms</b> support up to eight people. Bots fill spare seats. Anyone with the code can enter. The host keeps the room alive. Keep that tab open.</p><p>Rooms use PeerJS Cloud and WebRTC. Peers may see connection information. If direct play fails, the game can send encrypted game data via the public EMQX test broker. This experimental route may be slower or unavailable. Pick a nickname. Solo play needs no signaling.</p>'+(native?'':'<p>Add the game to your home screen from your browser. You can play solo offline after the first full load.</p><a class="download" href="Love-Snake-macOS-arm64.zip" download>Download for Mac · Apple silicon</a><p class="fine">Local build with an ad hoc signature. macOS may block this download.</p>'))
$('close').onclick=closePanel
$('panel').onclick=e=>{if(e.target===$('panel')){const r=$('panel').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()}}
$('leave').innerHTML=icon('left',21)
$('leave').onclick=()=>{
 modal('Leave the arena?',mode==='host'?'<p>This will close the room for everyone.</p>':'<p>Your personal best stays on this device.</p>')
 $('detail').insertAdjacentHTML('beforeend','<button id="confirm" class="primary">Leave arena</button><button id="stay">Keep playing</button>')
 $('confirm').onclick=()=>quit();$('stay').onclick=closePanel
}
$('boost').innerHTML=icon('boost',34)
$('invite').innerHTML=icon('link')+'<span>Invite</span>'
function updateCount(){
 if($('count'))$('count').textContent=roster.filter(p=>p?.human).length+' of 8 players'
}
function setBots(on){
 fillBots=on
 const key=serial
 actions.push(async()=>{
  for(let i=1;i<6;i++){
   if(key!==serial)return
   if(roster[i]?.human||peers.has(i))continue
   await local.seat(i,on?2:0)
   if(key!==serial)return
   roster[i]=on?robot(i):null
  }
  list()
 })
}
function drawInvite(url){
 if(typeof LoveQR!=='function')return
 const qr=LoveQR(0,'M')
 qr.addData(url);qr.make()
 const c=$('qr'),n=qr.getModuleCount()
 c.width=c.height=(n+8)*5
 const pen=c.getContext('2d')
 pen.fillStyle='white';pen.fillRect(0,0,c.width,c.height)
 pen.fillStyle='#11132c'
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))pen.fillRect((x+4)*5,(y+4)*5,5,5)
 c.hidden=false
}
$('invite').onclick=()=>{
 const url=shareURL()
 modal('Invite friends','<div class="ticket"><canvas hidden id="qr" aria-label="Scan to join"></canvas><div><small>ROOM CODE</small><div class="big">'+showCode(code)+'</div><p id="count"></p></div></div><input id="linkField" readonly aria-label="Invite link"><button id="copy" class="primary">Copy invite link</button>'+(navigator.share?'<button id="systemShare">Share…</button>':'')+(mode==='host'?'<label class="switch"><input type="checkbox" id="bots">Fill spare seats with bots</label>':'')+'<p class="fine">Scan the code or share the link. Anyone with it can join. The room closes when the host leaves.</p>')
 $('linkField').value=url;$('linkField').onclick=()=>$('linkField').select()
 updateCount()
 if($('bots')){
  $('bots').checked=fillBots
  $('bots').onchange=e=>setBots(e.target.checked)
 }
 drawInvite(url)
 $('copy').onclick=async()=>{
  try{if(native)await bridge.postMessage({op:'copy',text:url});else await navigator.clipboard.writeText(url);$('copy').textContent='Copied!'}
  catch{$('linkField').select();$('copy').textContent=document.execCommand('copy')?'Copied!':'Select the link and copy'}
 }
 if($('systemShare'))$('systemShare').onclick=()=>navigator.share({title:'Love Snake',text:'Join my Love Snake room',url}).catch(()=>{})
}
function joinUI(on,room=''){
 joining=on;$('codeEntry').hidden=!on;$('code').value=room?showCode(room):''
 $('cancel').hidden=!on;document.querySelector('.split').hidden=on
 $('status').textContent=''
 $('headline').textContent=on?'Join a friend’s arena':'A shared arena for up to 8 players'
 $('create').innerHTML=on?'Join room '+icon('arrow',23):icon('users',24)+'Create room'
}
function spinner(on){
 busy=on
 for(const el of $('start').querySelectorAll('input,button'))el.disabled=on&&el.id!=='cancel'
 if(on){$('cancel').hidden=false;$('status').textContent=joining?'Connecting to the host…':'Opening the arena…'}
}
function quit(message=''){
 scopeView?.leave()
 serial++;clearInterval(simTimer);clearTimeout(timer);clearTimeout(fallbackTimer);relay?.close();relay=null;usingRelay=false
 mode='menu';closePanel();$('world').hidden=true;$('lobby').hidden=false;$('signature').hidden=false
 const p=owner;owner=null;conn=null;peers.clear();p?.destroy();hud.key=''
 aim=-1;press=false;held.clear();finger=null;$('pad').hidden=true
 snap=old=local=cam=null;actions=[];roster=[];waiting=null;self=0;lastInput=0;lastDeath=0;stepCount=0
 code='';fillBots=true;spinner(false);joinUI(false);$('status').textContent=message
 try{history.replaceState(null,'',location.pathname)}catch{}
}
function fail(message){quit(message||'We lost the connection. Try again.')}
function enter(kind){
 mode=kind;spinner(false);clearTimeout(timer);clearTimeout(fallbackTimer);$('status').textContent=''
 $('lobby').hidden=$('signature').hidden=true;$('world').hidden=false
 $('roomLabel').textContent=kind==='solo'?'Arena':kind==='host'?'Hosting':usingRelay?'Relay':'Room'
 $('room').textContent=code?showCode(code):'Solo'
 $('invite').hidden=kind==='solo';$('respawn').hidden=true;$('guide').hidden=false
 $('guide').textContent=matchMedia('(pointer:coarse)').matches?'Drag to steer · Hold ⚡ to boost':'Move or use arrows to steer · Hold space to boost'
 liveSince=performance.now();lastUI=0;didGuide=false
 scopeView?.entered()
 if(code)try{history.replaceState(null,'','#room='+code)}catch{}
}
function statusMsg(e){
 if(e.type==='peer-unavailable')return 'Room not found. Check the code or ask the host to reopen it.'
 if(e.type==='unavailable-id')return 'That room code was taken. Create a new room.'
 return 'Could not establish an online room. Try a different network or play solo.'
}
function write(c,msg){
 try{if(c?.open){c.send(typeof msg==='string'||msg instanceof ArrayBuffer?msg:JSON.stringify(msg));return true}}
 catch{c?.close()}
 return false
}
const bots=['Noodle','Mochi','Peach','Jelly','Wisp','Kiwi','Pip','Zuzu']
const robot=i=>({name:bots[i],human:false,color:i})
function human(name,wish,index){
 let shade=Number.isInteger(wish)&&colors[wish]?wish:index
 const used=new Set(roster.filter((r,j)=>j!==index&&r?.human).map(r=>r.color))
 if(used.has(shade))shade=colors.findIndex((v,k)=>!used.has(k))
 return {name:clean(name)||'Player',human:true,color:shade}
}
function recolor(){
 const used=new Set(roster.filter(n=>n?.human).map(n=>n.color))
 for(const n of roster)if(n&&!n.human){
  if(used.has(n.color))n.color=colors.findIndex((v,i)=>!used.has(i))
  used.add(n.color)
 }
}
function list(){
 recolor();updateCount()
 for(const [i,d] of peers)write(d.link,{t:'seats',you:i,roster})
}
function accept(c,key){
 if(peers.size>=7){c.on('open',()=>{write(c,{t:'full'});setTimeout(()=>c.close(),600)});return}
 let id=-1,control=null,closed=false
 const expire=setTimeout(()=>{if(id<0)c.close()},12000)
 c.on('data',data=>{
  if(key!==serial||closed||typeof data!=='string'||data.length>300)return
  let m;try{m=JSON.parse(data)}catch{return}
  if(!m||typeof m!=='object')return
  if(m.t==='hello'&&id===-1){
   id=roster.findIndex((r,i)=>i>0&&!r?.human&&!peers.has(i))
   if(id<0){write(c,{t:'full'});setTimeout(()=>c.close(),500);return}
   clearTimeout(expire)
   control={link:c,a:-1,dash:false,heard:0,ready:false};peers.set(id,control)
   const seat=id
   actions.push(async()=>{
    if(key!==serial||closed)return
    await local.seat(seat,1)
    if(key!==serial||closed)return
    roster[seat]=human(m.name,m.color,seat);control.ready=true
    list();write(c,packet(local.state));toast(roster[seat].name+' joined')
   })
  }else if(control&&m.t==='turn'&&Number.isInteger(m.a)&&m.a>=-1&&m.a<1024){
   control.a=m.a;control.dash=m.boost===true;control.heard=performance.now();trace?.remote()
  }
 })
 function drop(){
  clearTimeout(expire);if(closed)return;closed=true
  if(key!==serial||id<1||peers.get(id)!==control)return
  peers.delete(id)
  actions.push(async()=>{
   if(key!==serial)return
   const present=roster[id]
   const botSeat=id<6&&fillBots
   await local.seat(id,botSeat?2:0)
   if(key!==serial)return
   roster[id]=botSeat?robot(id):null;list()
   if(present?.human)toast(present.name+' left')
  })
 }
 c.on('close',drop);c.on('error',drop)
}
function admit(c,key,me){
 conn=c
 c.on('open',()=>{
  const hello=()=>{
   if(key!==serial||conn!==c||!c.open||mode!=='menu')return
   write(c,{t:'hello',...me})
   if(c.relay)setTimeout(hello,1700)
  }
  hello()
 })
 c.on('data',receive)
 function receive(data){
  if(key!==serial||conn!==c)return
  if(data instanceof Blob){data.arrayBuffer().then(buf=>receive(buf)).catch(()=>{});return}
  if(data instanceof ArrayBuffer){
   const f=unpack(data)
   if(!f||!roster[self]||f[base(self)]!==1)return
   if(mode!=='guest')enter('guest')
   old=snap;snap=f;lastFrame=performance.now();trace?.sample(null,data.byteLength);return
  }
  if(typeof data!=='string'||data.length>2048)return
  let m;try{m=JSON.parse(data)}catch{return}
  if(m?.t==='full'){fail('That room has eight players. Try another.');return}
  if(m?.t!=='seats'||!Array.isArray(m.roster)||m.roster.length!==CAP||!Number.isInteger(m.you)||m.you<1||m.you>=CAP)return
  if(m.roster.some(s=>s&&(!Number.isInteger(s.color)||!colors[s.color]||!clean(s.name))))return
  self=m.you;roster=m.roster.map(s=>s?{name:clean(s.name),color:s.color,human:!!s.human}:null);updateCount()
 }
 const gone=()=>{
  if(key!==serial||conn!==c)return
  if(!c.relay&&mode==='menu'){fallback(key,me);return}
  fail('The host left or the connection closed.')
 }
 c.on('close',gone);c.on('error',gone)
}
function fallback(key,me){
 if(key!==serial||mode!=='menu'||usingRelay)return
 usingRelay=true
 const oldLink=conn;conn=null;oldLink?.close()
 $('status').textContent='Trying the encrypted relay…'
 relay=gameRelay(code,false,c=>admit(c,key,me),()=>{
  if(key===serial)fail('Could not reach the room. Check the code or try a different network.')
 })
}
function standby(key){
 if(key!==serial||mode!=='host')return
 relay=gameRelay(code,true,c=>accept(c,key),()=>{
  if(key===serial)setTimeout(()=>standby(key),45000)
 })
}
async function begin(kind,room=''){
 if(busy)return
 const key=++serial
 const me={name:clean($('nickname').value)||randomName(),color}
 $('nickname').value=me.name;save();spinner(true);code=room
 if(kind==='host')code=makeRoom()
 timer=setTimeout(()=>{if(key===serial)fail('The room took too long to connect. Try another network or solo play.')},22000)
 try{
  if(kind!=='guest'){
   const fresh=await makeArena(Math.floor(Math.random()*99990))
   if(key!==serial)return
   local=fresh;roster=Array.from({length:8},(_,i)=>i===0?human(me.name,color,0):i<6?robot(i):null);recolor()
   snap=local.state.slice();lastFrame=performance.now()
  }
  if(kind==='solo'){enter('solo');clock(key);return}
  if(kind==='guest'&&(forceRelay||typeof RTCPeerConnection==='undefined')){fallback(key,me);return}
  if(typeof Peer!=='function'||typeof RTCPeerConnection==='undefined')throw Error('No WebRTC')
  const peer=kind==='host'?new Peer(prefix+code):new Peer()
  owner=peer
  peer.on('open',()=>{
   if(key!==serial||mode!=='menu')return
   if(kind==='host'){enter('host');clock(key);standby(key)}
   else if(!usingRelay){
    fallbackTimer=setTimeout(()=>fallback(key,me),4800)
    admit(peer.connect(prefix+code,{reliable:true,serialization:'raw'}),key,me)
   }
  })
  peer.on('connection',c=>{if(kind==='host'&&key===serial)accept(c,key);else c.close()})
  peer.on('disconnected',()=>{
   if(key!==serial||mode==='menu'||peer.destroyed)return
   setTimeout(()=>{if(key===serial&&peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}},1800)
  })
  peer.on('error',e=>{if(key!==serial)return;if(mode==='menu'){if(kind==='guest'&&e.type!=='peer-unavailable')fallback(key,me);else if(!usingRelay)fail(statusMsg(e))}else if(mode==='host')toast('Room signaling interrupted. Existing players can continue.')})
 }catch(e){if(key===serial)fail(kind==='solo'?'The engine could not start. Reload the game.':statusMsg(e))}
}
$('join').innerHTML=icon('link')+'Join room'
$('solo').innerHTML=icon('play',16)+'Play solo'
$('join').onclick=()=>{joinUI(true);$('code').focus()}
$('cancel').onclick=()=>quit()
$('solo').onclick=()=>begin('solo')
$('start').onsubmit=e=>{
 e.preventDefault();if(busy)return
 if(!joining){begin('host');return}
 const room=readCode($('code').value)
 if(!room){$('status').textContent='Enter an eight-character room code or invite link.';return}
 begin('guest',room)
}
const roomHash=readCode(location.hash||location.search)
joinUI(!!roomHash,roomHash)
window.addEventListener('hashchange',()=>{if(mode==='menu'){const room=readCode(location.hash);joinUI(!!room,room)}})

function steer(){
 if(!snap||$('panel').open)return {a:-1,boost:false}
 const has=(...keys)=>keys.some(k=>held.has(k))
 const x=Number(has('ArrowRight','KeyD'))-Number(has('ArrowLeft','KeyA'))
 const y=Number(has('ArrowDown','KeyS'))-Number(has('ArrowUp','KeyW'))
 if(x||y)aim=turn(x,y)
 return {a:aim,boost:press||has('Space','ShiftLeft','ShiftRight')}
}
const controls=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight']
window.addEventListener('keydown',e=>{
 if(mode==='menu'||$('panel').open)return
 if(e.code==='KeyV'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){if(!e.repeat)$('systemToggle').click();return}
 if(e.key==='Escape'){$(trace?'scopeClose':'leave').click();return}
 if(e.target.id==='cursor'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return
 if(controls.includes(e.code)){e.preventDefault();held.add(e.code);lastInput=performance.now()}
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{held.clear();press=false;finger=null;$('pad').hidden=true})
function pointer(e){
 if(mode==='menu'||$('panel').open)return
 let u,v
 if(e.pointerType==='mouse'){
  if(!cam)return
  u=e.clientX-W/2-(snap[base(self)+9]/10-cam.x)*screenZoom
  v=e.clientY-H/2-(snap[base(self)+10]/10-cam.y)*screenZoom
 }else{
  if(!finger||finger.id!==e.pointerId)return
  u=e.clientX-finger.x;v=e.clientY-finger.y
  const m=Math.max(1,Math.hypot(u,v)/32)
  $('pad').firstChild.style.transform='translate('+u/m+'px,'+v/m+'px)'
 }
 if(Math.hypot(u,v)>6){aim=turn(u,v);lastInput=performance.now()}
}
arena.onpointermove=pointer
arena.onpointerdown=e=>{
 if(mode==='menu'||e.button!==0)return
 arena.setPointerCapture(e.pointerId)
 if(e.pointerType==='mouse')press=true
 else{
  finger={id:e.pointerId,x:e.clientX,y:e.clientY}
  $('pad').hidden=false;$('pad').style.left=e.clientX+'px';$('pad').style.top=e.clientY+'px'
 }
 pointer(e)
}
arena.onpointerup=arena.onpointercancel=arena.onlostpointercapture=e=>{
 if(e.pointerType==='mouse')press=false
 else if(finger?.id===e.pointerId){finger=null;$('pad').hidden=true}
}
$('boost').onpointerdown=e=>{e.preventDefault();$('boost').setPointerCapture(e.pointerId);press=true}
$('boost').onlostpointercapture=$('boost').onpointercancel=$('boost').onpointerup=()=>press=false
function clock(key){
 let due=performance.now(),running=false
 simTimer=setInterval(async()=>{
  if(running||key!==serial||performance.now()<due)return
  running=true
  try{
   for(const task of actions.splice(0)){await task();if(key!==serial)return}
   const now=performance.now(),move=steer(),wishes=Array(16).fill(0)
   for(let i=0;i<CAP;i++){
    const a=local.state,b=base(i)
    if(!a[b])continue
    const remote=peers.get(i),signal=i===0?move:remote&&now-remote.heard<1500?remote:null
    const auto=!signal||signal.a<0
    wishes[i*2]=auto?(stepCount%4===0?bot(a,i):a[b+6]):signal.a
    wishes[i*2+1]=signal&&(signal.boost||signal.dash)?1:0
   }
   const began=trace&&performance.now()
   await local.step(wishes)
   const elapsed=began==null?null:performance.now()-began
   if(key!==serial)return
   old=snap;snap=local.state.slice();lastFrame=performance.now()
   stepCount++
   let payload=0
   if(mode==='host'&&peers.size&&stepCount%2===0){
    const buf=packet(snap)
    for(const d of peers.values())if(d.ready&&!d.link.relay&&(d.link.dataChannel?.bufferedAmount||0)<56000&&d.link.open){if(write(d.link,buf))payload+=buf.byteLength}
    if(stepCount%6===0&&relay?.frame(buf))payload+=buf.byteLength
   }
   trace?.sample(elapsed,payload,move,stepCount%4===1)
   due=Math.max(due+1000/30,now-40)
  }catch(e){if(key===serial)fail('Match interrupted. Please start again.')}
  finally{running=false}
 },8)
}
function hud(t){
 const h=base(self),s=snap,score=s[h+3]
 $('score').textContent=score
 if(s[h+4]>best){best=s[h+4];save()}
 $('best').textContent='BEST '+best
 $('meter').firstChild.style.transform='scaleX('+s[h+8]/100+')'
 if(!didGuide&&(lastInput||t-liveSince>8500)){didGuide=true;$('guide').hidden=true}
 if(s[h+1]){
  $('respawn').hidden=false
  $('respawn').firstChild.textContent='Burst by '+(roster[s[h+15]]?.name||'a rival')
  $('respawn').lastChild.textContent='Back in '+(s[h+1]/30).toFixed(1)+' s'
  lastDeath=t
 }else if(lastDeath){$('respawn').hidden=true;lastDeath=0;aim=-1}
 const ranks=roster.map((p,i)=>({p,i,h:base(i)})).filter(r=>r.p&&s[r.h]).sort((a,b)=>s[b.h+3]-s[a.h+3]||a.i-b.i)
 const key=ranks.map(r=>r.i+':'+s[r.h+3]+':'+r.p.name+':'+r.p.color+':'+r.p.human).join('.')
 if(key!==hud.key){
  hud.key=key
  $('scores').replaceChildren(...ranks.map(({p,i,h})=>{
   const d=document.createElement('div'),dot=document.createElement('i'),who=document.createElement('span'),n=document.createElement('b')
   dot.style.background=colors[p.color];who.className='who'
   if(i===self)d.className='me'
   who.textContent=i===self?'You':p.name;n.textContent=s[h+3];d.append(dot,who)
   if(!p.human){const robot=document.createElement('small');robot.textContent='BOT';d.append(robot)}
   d.append(n);return d
  }))
 }
 radar(s,self,roster)
}
function draw(t){
 requestAnimationFrame(draw)
 if(mode==='menu'){
  if(t-lastDraw<(prefersCalm?1000:40)&&lastDraw>0)return
  lastDraw=t;lobbyPaint(prefersCalm?0:t);return
 }
 if(!snap)return
 if(mode==='guest'&&t-lastFrame>16000){fail('Lost contact with the host. Ask them to reopen the room.');return}
 if(mode==='guest'&&t-connectionTime>32){connectionTime=t;const move=steer();if(write(conn,{t:'turn',...move}))trace?.sent(move)}
 render(snap,old,Math.max(0,Math.min(1,(t-lastFrame)/(mode==='guest'?(usingRelay?200:66.67):33.33))),self,roster,t)
 trace?.paint()
 if(t-lastUI>110){lastUI=t;hud(t);trace?.hud()}
}
window.addEventListener('pagehide',()=>owner?.destroy())
requestAnimationFrame(draw)
if('serviceWorker' in navigator&&location.protocol==='https:'&&location.hostname==='love-snake.akeyo.io')navigator.serviceWorker.register('sw.js').catch(()=>{})
