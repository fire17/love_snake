'use strict'
// A read-only projection of the frame stream. Never drive the game clock
// from this view. The only strong references to history live here.
scopeView=(()=>{
 const panel=$('system'),toggle=$('systemToggle'),range=$('cursor')
 const lime='#dcff57',mint='#63f3d8',pink='#ff789b',violet='#c2a2ff',blue='#85c5ff',orange='#ffbd72'
 const seconds=12
 let wanted=false,guest=false,layer='',focus='',frozen=null,index=0,history=[],pending=new Set()
 let filter='All',activity={},viewTime=0,previousEvent,remoteCount=0,lastMove=null,sendCount=0
 let rates,stats,series,latest,viewId=0
 const path={
  input:'M4 3l16 9-7 1 4 7-3 1-4-7-5 5z',
  bots:'M5 7h14q2 0 2 3v8q0 2-2 2H5q-2 0-2-2v-8q0-3 2-3M12 7V3m-2 0h4M8 12v2m8-2v2M3 13H1m20 0h2',
  people:paths.users, engine:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M8 4l9 5',
  screen:'M3 4h18v13H3zM8 21h8m-4 0v-4',state:'M3 6a9 4 0 1 0 18 0a9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0',
  radio:'M4 20a12 12 0 0 1 0-16M20 20a12 12 0 0 0 0-16M8 17A7 7 0 0 1 8 7m8 0a7 7 0 0 1 0 10M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  turn:'M4 20v-5q0-8 8-8h8m-5-5 5 5-5 5',gain:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  test:'M2 12h7m-3-3 3 3-3 3m16-3h-7m3-3-3 3 3 3M12 2v4m0 12v4',
  hit:'M4 5l5 5M20 5l-5 5M4 19l5-5m11 5-5-5M12 1v5m0 12v5M2 12h4m12 0h4',
  life:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  rank:'M3 20h18M5 16v-5m7 5V4m7 12V8'
 }
 const glyph=k=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.75"><path d="'+path[k]+'"/></svg>'
 const xy=(s,b)=>Math.round(s[b+9]/10)+', '+Math.round(s[b+10]/10)
 const deg=a=>a<0?'Auto':Math.round(a*360/1024)%360+'°'
 const fmt=n=>n==null?'–':n===0?'< 0.01':n.toFixed(2)
 const source=name=>ruleText.split(/\n(?=(?:priv|pub) fn )/).find(s=>s.startsWith('priv fn '+name+'(')||s.startsWith('pub fn '+name+'('))?.match(/^[\s\S]*?\n\}/)?.[0]
 const nodes={
  input:['Steering','input',mint,'steer',steer,'Arrow keys, a pointer or a touch set your requested heading. Hold Space to boost. Auto steers until you take over.'],
  bots:['Bot pilots','bots',violet,'bot',bot,'Each pilot weighs nearby food and steers away from danger. The host revisits automatic headings every fourth tick.'],
  peers:['Players','people',blue,'accept',accept,'The host accepts a direction and boost request from each guest. Stale inputs switch to autopilot after 1.5 seconds.'],
  core:['Love engine','engine',lime,'snake_step','step','One Love step moves the snakes, checks food and resolves collisions. Select Rules to look inside a tick.'],
  render:['Canvas','screen',mint,'render',render,'The game draws between the last two snapshots to smooth movement. FPS counts completed canvas draws here.'],
  state:['Your state','state',orange,'Arena frame',makeArena,'Position, energy and score come from your slot in the shared frame. Your score resets on respawn.'],
  packet:['Broadcast','radio',blue,'packet',packet,'The host packs frames for direct peers and the relay. Payload counts queued snapshot bytes before transport overhead.'],
  send:['Send turn','radio',violet,'write',write,'Your client submits steering to the host. The relay can combine repeated requests.'],
  host:['Room host','people',blue,'Host · snake_step','step','The room host runs Love. Only the arriving tick and state are visible here.'],
  receive:['Snapshots','state',lime,'unpack',unpack,'Complete snapshots arrive from the host. A delayed packet does not change how the next one is decoded.'],
  rank:['Standings','rank',violet,'hud',hud,'The scoreboard sorts active players by their current score. The local best stays on this device.'],
  turn:['Movement','turn',mint,'turn','turn','Turn up to 11.25° per tick. Boost spends two energy to move 8.7 units instead of 5.3 before rounding or wall contact.'],
  grow:['Eat & grow','gain',orange,'grow','grow','Food within 24.6 world units adds points and extends the trail by two or four samples, up to 144.'],
  winner:['Contacts','test',pink,'winner','winner','An unshielded head touching a rival’s trail within 20.5 units bursts. Your own trail is safe.'],
  resolve:['Resolve hits','engine',lime,'snake_step','step','All contact tests see the same post-motion frame. Head-on contact can burst both players at once.'],
  scatter:['Scatter','hit',pink,'scatter','scatter','A burst returns food to the arena along the trail. The markers below come from observed frame changes.'],
  life:['Respawn','life',mint,'spawn','spawn','After 72 ticks a new life begins with a fresh trail, full energy and 72 ticks of protection.'],
  kills:['Knockouts','rank',violet,'Credit · snake_step','step','Each collision credits the owner of the trail that was hit. Everyone can score on the same tick.']
 }
 const localIds=['input','bots','peers','core','render','state','packet']
 const guestIds=['input','send','host','receive','render','state','rank']
 const ruleIds=['turn','grow','winner','resolve','scatter','life','kills']
 const pathsIn=['M85 77 V90 Q85 104 100 104 H196 Q211 104 211 119 V127','M280 77V127','M475 77 V90 Q475 104 460 104 H364 Q349 104 349 119 V127']
 const pathsOut=['M211 199 V207 Q211 222 196 222 H100 Q85 222 85 237 V249','M280 199 V249','M349 199 V207 Q349 222 364 222 H460 Q475 222 475 237 V249']
 const chain=['M161 43H204','M356 43H399',pathsIn[2]]
 const writeText=(el,value)=>{if(el.textContent!==String(value))el.textContent=value}
 function graph(next,selected){
  layer=next
  const rule=next==='rules',ids=rule?ruleIds:guest?guestIds:localIds
  $('networkTab').setAttribute('aria-pressed',!rule);$('rulesTab').setAttribute('aria-pressed',rule)
  const links=[...(rule||guest?chain:pathsIn),...pathsOut]
  $('graph').innerHTML='<svg id="wires" viewBox="0 0 560 326" preserveAspectRatio="none">'+links.map((d,i)=>{
   const id=ids[i<3?i:i+1],col=nodes[id][2]
   return '<g id="wire-'+id+'" stroke="'+col+'"><path fill="none" stroke-width="1.6" d="'+d+'"/><path d="M-4 -4 L0 0 L4 -4" transform="translate('+
    ((guest||rule)&&i<2?(i?'395 43':'200 43')+') rotate(-90)':(i<3?[211,280,349][i]+' 123':[85,280,475][i-3]+' 245')+')')+'" stroke-width="2" fill="none"/><circle r="4" fill="'+col+'" opacity="0"><animateMotion id="pulse-'+id+'" path="'+d+'" dur=".37s" begin="indefinite"/><animate id="flash-'+id+'" attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.84;1" dur=".37s" begin="indefinite"/></circle></g>'
  }).join('')+'</svg>'+ids.map((id,i)=>{
   const [label,sym,col]=nodes[id]
   return '<button class="node n'+i+'" style="--tone:'+col+'" id="node-'+id+'"><strong>'+glyph(sym)+label+'</strong><span id="data-'+id+'">…</span></button>'
  }).join('')
  for(const id of ids)$('node-'+id).onclick=()=>select(id)
  activity={};select(selected||ids[3]);viewTime=0
 }
 function select(id){
  focus=id
  for(const el of $('graph').querySelectorAll('.node'))el.setAttribute('aria-pressed',el.id==='node-'+id)
  const n=nodes[id]
  $('functionName').innerHTML=glyph(n[1])+'<span></span>'
  $('functionName').lastChild.textContent=n[3]
  $('functionName').style.color=n[2]
  $('explain').textContent=n[5]
  const src=n[4],file=typeof src==='string'?'game/arena.blood':[bot,packet,unpack,makeArena].includes(src)?'engine.js':src===render?'paint.js':'app.js'
  $('codeView').textContent='// '+file+'\n'+(typeof src==='string'?source(src):src.toString())
  $('codeView').scrollTop=0
  redraw()
 }
 function pulse(id,t,active){
  const w=$('wire-'+id)
  if(!w)return
  w.classList.toggle('quiet',!active)
  if(!active||frozen||prefersCalm||t-(activity[id]||-1000)<410)return
  activity[id]=t
  $('pulse-'+id).beginElement?.();$('flash-'+id).beginElement?.()
 }

 function meterSetup(){
  const titles=['Draw FPS',guest?'Frames / s':'Ticks / s',guest?'In · KiB/s':'Step · ms']
  $('meters').innerHTML=titles.map((title,i)=>'<div title="'+['Completed draws per second',guest?'Accepted snapshots per second':'Completed simulation steps per second',guest?'Snapshot payload per second':'Mean wall time for a Love step, including the native bridge if used'][i]+'"><small>'+title+'</small><b id="rate'+i+'">–</b><svg viewBox="0 0 60 20"><path id="spark'+i+'" stroke="'+[mint,violet,lime][i]+'" stroke-width="1.75" fill="none" stroke-linejoin="round"/></svg></div>').join('')
 }
 const resetRates=()=>({start:performance.now(),draws:0,steps:0,ms:0,n:0,bytes:0})
 function measure(t){
  const duration=(t-stats.start)/1000
  if(duration<.52)return
  const data=[Math.round(stats.draws/duration),Math.round(stats.steps/duration),guest?stats.bytes/1024/duration:stats.n?stats.ms/stats.n:null]
  series=series.slice(-19).concat([data])
  rates={data,series};stats=resetRates()
 }
 let lastRates
 function showRates(r){
  if(lastRates===r)return
  lastRates=r
  r.data.forEach((v,i)=>{
   writeText($('rate'+i),v==null?'–':i!==2?v:guest?v.toFixed(1):fmt(v))
   const values=r.series.map(s=>s[i]??0)
   const hi=Math.max(...values,0.01),lo=Math.min(...values,hi*.6)
   $('spark'+i).setAttribute('d',values.map((n,j)=>(j?'L':'M')+(60-(values.length-j-1)*3.1)+' '+(18-16*(n-lo)/(hi-lo))).join(' '))
  })
 }
 function sample(ms,bytes,move,think=false){
  const t=performance.now(),s=snap,prev=history.at(-1),p=prev?.s,events=[]
  stats.steps++;stats.bytes+=bytes
  if(ms!=null){stats.ms+=ms;stats.n++}
  const name=i=>i===self?'You':roster[i]?.name||'Player '+(i+1)
  let users=0,bots=0,hits=0,waiting=0,kills=0,up=0,respawns=0
  function log(text,id,color,mine=false){events.push({text,id,color,mine})}
  for(let i=0;i<CAP;i++){
   const b=base(i),role=s[b]
   if(p&&p[b]!==role){
    if(p[b])log((prev.names[i]||'Player')+' left',guest?'host':'peers',blue)
    if(role)log(name(i)+' joined',guest?'host':'peers',blue)
   }
   if(!role)continue
   if(role===1)users++;else bots++
   if(s[b+1])waiting++;else up++
   kills+=s[b+11]
   if(!p||p[b]!==role)continue
   if(p[b+12]!==s[b+12]){log(name(i)+' · respawn','life',mint,i===self);respawns++;continue}
   const gain=s[b+3]-p[b+3]
   if(gain>0)log(name(i)+' +'+gain+(gain===1?' pt':' pts'),'grow',orange,i===self)
   if(!p[b+1]&&s[b+1]){log(name(i)+' hit '+name(s[b+15]),'resolve',pink,i===self||s[b+15]===self);hits++}
   if(i===self&&s[b+14]!==p[b+14])log(s[b+14]?'Boost on':'Boost off','turn',mint,true)
  }
  const intent=move||lastMove||{a:-1,boost:false}
  if(prev&&prev.intent.a===-1&&intent.a>=0)log('Manual steering','input',mint,true)
  if(!prev)log(guest?'Receiving snapshots':mode==='host'?'Host connected':'Solo started',guest?'receive':'core',lime)
  const direct=guest?Number(!usingRelay):[...peers.values()].filter(d=>d.ready&&!d.link.relay).length
  const via=guest?Number(usingRelay):[...peers.values()].filter(d=>d.ready&&d.link.relay).length
  const f={t,s,ms,bytes,events,intent,users,bots,hits,waiting,kills,up,respawns,think,direct,via,
   rates,remoteCount,sendCount,colors:roster.map(a=>a?.color),names:roster.map((a,i)=>name(i)),draws:viewId}
  history.push(f)
  while(history.length>380||history[0].t<t-seconds*1000)history.shift()
  latest=f
  if(!frozen){
   pending.add('state')
   if(guest)pending.add('host')
   if(!guest){
    if(move.a>=0||think||move.boost)pending.add('input')
    if(bots&&think)pending.add('bots')
    if(bytes)pending.add('packet')
    if(up){pending.add('turn');pending.add('grow');pending.add('winner')}
    if(hits){pending.add('scatter');pending.add('kills')}
    if(waiting||respawns)pending.add('life')
   }
  }
 }
 function display(f){
  const {s,intent,up,users,bots,direct,via,waiting,kills}=f,b=base(self),a=s[b+5],score=s[b+3],energy=s[b+8]
  const role=guest?'Guest':mode==='host'?'Host':'Solo'
  const platform=native?'Native':'WASM'
  const link=via&&direct?'Mixed':via?'Relay':direct?'WebRTC':'Idle'
  const node=(id,value,quiet=false)=>{
   const el=$('data-'+id)
   if(el){writeText(el,value);el.parentElement.classList.toggle('quiet',quiet)}
  }
  const out=direct+via
  const count='Tick '+s[0].toLocaleString('en-US')
  const life=s[b+1]?'Back in '+(s[b+1]/30).toFixed(1)+' s':s[b+13]?'Shielded':'Active'
  if(layer==='flow'){
   node('input',deg(intent.a)+(intent.boost?' · Boost':' · '+energy+'%'))
   node('bots',bots+' active',!bots)
   node('peers',mode==='solo'?'Solo · 1':users+' / 8',!out)
   node('core',platform+'  ·  '+count)
   node('render',f.draws.toLocaleString('en-US')+' draws')
   node('state',xy(s,b))
   node('packet',out?link:mode==='solo'?'Off · Solo':'Waiting',!out)
   node('send',link);node('host',users+' players')
   node('receive',count+'  ·  '+(f.bytes/1024).toFixed(1)+' KiB')
   node('rank',score+' pts')
  }else{
   node('turn',deg(a)+(s[b+14]?' · Boost':''));node('grow',s[b+2]+' samples')
   node('winner',up+' in play');node('resolve',count+'  ·  '+waiting+' out')
   node('scatter',f.hits?f.hits+' burst':'Idle',!f.hits)
   node('life',waiting?waiting+' waiting':life,!waiting)
   node('kills',kills+' total',!kills)
  }
  const time=fmt(f.ms)+' ms'
  const details={
   input:['Aim '+deg(intent.a),'Heading '+deg(a),intent.boost?'Boost requested':'Cruising'],
   bots:[bots+' bots',f.think?'Recalculate':'Hold course',count],
   peers:[users+' human'+(users===1?'':'s'),f.remoteCount+' turns',link],
   core:[role+' · '+platform,up+' in play',waiting+' out',time],
   render:[role,f.draws+' draws',count],
   state:['X '+(s[b+9]/10).toFixed(1),'Y '+(s[b+10]/10).toFixed(1),score+' pts',energy+'% energy'],
   packet:[direct+' direct',via+' relay',f.bytes+' B queued'],
   send:[f.sendCount+' requests',deg(intent.a),link],
   host:[users+' people',bots+' bots',count],
   receive:[role+' · '+link,f.bytes+' B',count],
   rank:[users+' people',bots+' bots',score+' pts'],
   turn:['Heading '+deg(a),energy+'% energy',s[b+14]?'Boosting':life],
   grow:[score+' pts',s[b+2]+' / 144 samples','Best '+s[b+4]],
   winner:[up+' in play',life,waiting+' out'],
   resolve:[count,f.hits+' new bursts',waiting+' waiting'],
   scatter:[f.hits+' new bursts','Food slot '+s[2]],
   life:[life,'Life '+s[b+12],s[b+13]+' shield ticks'],
   kills:['You '+s[b+11],'All '+kills,count]
  }
  const info=details[focus]
  const row=$('values')
  if(row.children.length!==info.length)row.replaceChildren(...info.map(()=>document.createElement('span')))
  info.forEach((value,i)=>writeText(row.children[i],value))
  showRates(f.rates)
  for(const id of ['input','bots','peers','render','state','packet','send','host','rank','turn','grow','winner','scatter','life','kills']){
   const active=pending.has(id)
   if(active||!activity[id]||f.t-activity[id]>630||frozen)pulse(id,f.t,active)
  }
  pending.clear()
 }

 function recorded(f){
  const {s}=f,b=base(self),c=$('past').getContext('2d')
  c.clearRect(0,0,480,320)
  for(let k=FOOD;k<SIZE;k+=3)circle(c,s[k]/50,s[k+1]/50,s[k+2]>1?2:1.2,'#9eabf983')
  c.lineCap='round';c.lineJoin='round'
  for(let n=1;n<=CAP;n++){
   const i=(self+n)%CAP,h=base(i)
   if(!s[h])continue
   const x=s[h+9]/50,y=s[h+10]/50,col=colors[f.colors[i]]||'#b4b7df'
   if(!s[h+1]){
    const trail=new Path2D()
    trail.moveTo(x,y)
    for(let k=0;k<s[h+2];k++)trail.lineTo(s[h+16+k*2]/50,s[h+17+k*2]/50)
    line(c,trail,i===self?6:4,col);circle(c,x,y,5,col)
    if(i===self){c.beginPath();c.arc(x,y,10,0,TAU);c.strokeStyle='white';c.lineWidth=2;c.stroke()}
   }else{
    const hit=new Path2D();hit.moveTo(x-6,y-6);hit.lineTo(x+6,y+6);hit.moveTo(x+6,y-6);hit.lineTo(x-6,y+6)
    line(c,hit,4,pink)
   }
  }
  const event=f.events.filter(acceptEvent).map(e=>e.text).join(' · ')
  $('moment').textContent=event||'Tick '+s[0]
  $('momentData').textContent='You · '+s[b+3]+' pts · '+s[b+8]+'% energy'
 }
 function acceptEvent(e){return filter==='You'?e.mine:filter==='Bursts'?e.id==='resolve':true}
 for(const el of $('filter').children)el.onclick=()=>{
  filter=el.textContent
  for(const opt of $('filter').children)opt.setAttribute('aria-pressed',opt===el)
  previousEvent=null;redraw()
 }
 function timeline(frames,f){
  if(frozen)recorded(f)
  const cv=$('marks'),c=cv.getContext('2d'),list=[]
  c.clearRect(0,0,cv.width,cv.height)
  const max=frames.length-1
  for(let i=max;i>=0;i--){
   const r=frames[i],x=6+Math.round(888*i/Math.max(1,max))
   const energy=r.s[base(self)+8],height=6+energy*.25
   c.fillStyle='#454974'
   c.fillRect(x,24-height/2,2,height)
   const matches=r.events.filter(acceptEvent)
   if(!matches.length)continue
   c.fillStyle=matches[0].color;c.fillRect(x-2,1,5,46)
   for(const event of matches)if(list.length<14)list.push({r,event})
  }
  range.max=max;range.value=frozen?index:max
  const span=(frames[max].t-frames[0].t)/1000
  writeText($('offset'),frozen?'#'+f.s[0]:span.toFixed(1)+' s')
  if(!list.length){
   writeText($('records'),filter==='Bursts'?'No collisions recorded in this window.':'No matching events in this window.')
   previousEvent=null;return
  }
  if(previousEvent===list[0].r&&list.length===$('records').children.length&&!frozen)return
  previousEvent=list[0]?.r
  const rows=list.map(({r,event})=>{
   if(event.el){
    event.el.classList.toggle('chosen',!!frozen&&r===f)
    return event.el
   }
   const el=document.createElement('button')
   el.innerHTML='<i></i><span></span><small></small>'
   el.firstChild.style.background=event.color
   el.children[1].textContent=event.text
   el.lastChild.textContent='#'+r.s[0]
   if(frozen&&r===f)el.className='chosen'
   el.onclick=()=>{
    const frames=frozen||history,n=frames.indexOf(r)
    if(n<0){toast('This moment has left the trace.');return}
    pause(n)
    const next=ruleIds.includes(event.id)&&!guest?'rules':'flow'
    graph(next,guest&&ruleIds.includes(event.id)?'receive':event.id)
    $('replay').scrollIntoView({block:'nearest'})
   }
   event.el=el
   return el
  })
  const box=$('records')
  if(!box.firstElementChild)box.replaceChildren()
  for(let i=0;i<rows.length;i++)if(box.children[i]!==rows[i])box.insertBefore(rows[i],box.children[i]||null)
  while(box.children.length>rows.length)box.lastElementChild.remove()
 }
 function redraw(){
  const f=frozen?frozen[index]:latest
  if(!f||!trace)return
  display(f);timeline(frozen||history,f)
 }
 function playback(){
  $('liveTag').textContent=frozen?'Inspect':'Live'
  $('freeze').textContent=frozen?'▶  Live':'Ⅱ  Hold'
  $('freeze').title=frozen?'Return to the live trace':'Freeze the trace only. The game keeps running.'
  panel.classList.toggle('paused',!!frozen)
  $('offset').title=frozen?'Recorded tick. Game still live.':'Recorded time. Drag to inspect a frame.'
  previousEvent=null
  redraw()
 }
 function pause(i){
  if(!history.length)return
  if(!frozen){frozen=history.slice();pending.clear()}
  index=Math.min(frozen.length-1,Math.max(0,i));playback()
 }
 $('freeze').onclick=()=>{if(frozen){frozen=null;playback()}else pause(history.length-1)}
 range.addEventListener('pointerdown',()=>{if(!frozen)pause(history.length-1)})
 range.oninput=()=>pause(Number(range.value))
 range.onchange=()=>range.blur()
 $('networkTab').onclick=()=>graph('flow')
 $('rulesTab').onclick=()=>graph('rules')
 $('sourceButton').onclick=()=>{
  const code=$('codeView')
  code.hidden=!code.hidden;$('sourceButton').setAttribute('aria-expanded',!code.hidden)
  if(!code.hidden)$('inspect').scrollIntoView({block:'nearest'})
 }
 // A presentation error must never end a room or reset the player's life.
 function observe(fn){
  return function(...args){
   try{return fn(...args)}catch(error){
    console.error('System view closed',error)
    leave();toast('System view closed · Game still running')
   }
  }
 }
 const stream={
  sample:observe(sample),
  hud(){if(guest)pending.add('rank')},
  remote(){remoteCount++;pending.add('peers')},
  sent(move){lastMove=move;sendCount++;pending.add('input');pending.add('send')},
  paint:observe(function(){
   viewId++;stats.draws++
   pending.add("render")
   const t=performance.now()
   if(t-viewTime<95)return
   viewTime=t;measure(t)
   if(!frozen)redraw()
  })
 }
 function visible(on){
  panel.hidden=!on;toggle.setAttribute('aria-expanded',on)
  document.body.classList.toggle('observing',on)
  resize()
 }
 function open(){
  if(mode==='menu'||trace)return
  wanted=false;guest=mode==='guest'
  stats=resetRates();series=[];rates={data:[null,null,null],series}
  lastMove=null;sendCount=remoteCount=viewId=0
  trace=stream
  $('rulesTab').hidden=guest
  $('networkTab').textContent=guest?'Guest':'Flow'
  $('networkTab').disabled=guest
  $('codeView').hidden=true;$('sourceButton').setAttribute('aria-expanded',false)
  filter='All'
  for(const el of $('filter').children)el.setAttribute('aria-pressed',el.textContent===filter)
  visible(true);meterSetup();graph('flow');playback()
  panel.scrollTop=0
 }
 function leave(){
  wanted=false
  if(!trace)return
  trace=null;latest=frozen=previousEvent=null;history=[];pending.clear()
  $('records').replaceChildren();$('moment').textContent='';$('momentData').textContent=''
  $('past').getContext('2d').clearRect(0,0,480,320)
  visible(false)
 }
 $('scopeClose').onclick=leave
 toggle.onclick=()=>{
  if(trace){leave();return}
  if(mode!=='menu'){open();return}
  wanted=!wanted
  if(!joining&&!busy){if(wanted)begin('solo');return}
  toast(wanted?'System will open with the game':'System view off')
 }
 if(document.body.hasAttribute('data-live')||new URLSearchParams(location.search).get('view')==='system'){
  wanted=true
  if(!joining)queueMicrotask(()=>begin('solo'))
 }
 return {leave,entered:observe(()=>{if(wanted)open()})}
})()
