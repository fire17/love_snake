'use strict'
// Optional read-only projection. The game never waits for a viewer and
// accepts no simulation or steering messages from the visualizer.
scopeView=(()=>{
 const here=location.origin
 const other=new URL('atlas.html#live',location.href)
 let observingNative=false
 let viewer=null,until=0,timer=0,prev=null,next=0,draws=0,ticks=0,ms=0,total=0,since=0,turns=0,submitted=0
 let rates={},batch=[],move={a:-1},outgoing=0
 function send(value){
  if(native){
   if(!observingNative)return false
   bridge.postMessage({op:'projection',data:JSON.stringify({love:1,project:'snake',...value})}).then(active=>{
    if(!active){observingNative=false;idle()}
   }).catch(()=>{observingNative=false;idle()})
   return true
  }
  if(!viewer||viewer.closed)return false
  try{viewer.postMessage({love:1,project:'snake',...value},here==='null'?'*':here);return true}catch{return false}
 }
 function idle(){
  if(trace===stream)trace=null
  prev=null;batch=[];clearTimeout(timer)
 }
 function connect(){
  until=performance.now()+5000
  if(!native){clearTimeout(timer);timer=setTimeout(idle,5100)}
  if(mode==='menu'){send({status:'menu'});return}
  if(trace===stream)return
  prev=null;batch=[];draws=ticks=ms=total=turns=submitted=outgoing=next=0;rates={};move={a:-1}
  since=performance.now();trace=stream
 }
 function sample(elapsed,bytes,intent,think){
  const now=performance.now()
  if(!native&&(now>until||viewer?.closed)){idle();return}
  if(intent)move=intent
  ticks++;total+=bytes;ms+=elapsed||0;outgoing+=bytes
  const s=snap,b=base(self),active=[],events=[]
  const add=(id,txt)=>{active.push(id);events.push({id,text:txt})}
  let bots=0,players=0
  const paths=[]
  for(let i=0;i<CAP;i++){
   const h=base(i),name=i===self?'You':'Seat '+(i+1)
   if(!s[h])continue
   if(s[h]===2)bots++;else players++
   paths.push([roster[i]?.color||0,i===self,s[h+1],s[h+9],s[h+10],...s.subarray(h+16,h+16+2*s[h+2])])
   if(prev&&prev[h]===s[h]){
    if(prev[h+12]!==s[h+12])add('spawn',name+' returned')
    else{
     if(!prev[h+1]&&s[h+1])add('winner',name+' burst')
     if(s[h+3]>prev[h+3])add('grow',name+' +'+(s[h+3]-prev[h+3]))
     if(i===self&&prev[h+14]!==s[h+14])add('turn',s[h+14]?'Boost on':'Boost off')
    }
   }else if(prev)add('unpack',name+' joined')
  }
  if(mode!=='guest'){
   active.push('steer','turn','heading')
   if(think&&bots)active.push('bot')
   if(turns)active.push('unpack')
   if(bytes)active.push('packet')
  }else{
   active.push('unpack')
   if(submitted)active.push('steer')
  }
  if(draws)active.push('render')
  if(now-since>=500){
   const k=1000/(now-since)
   rates={'Draw FPS':Math.round(draws*k),[mode==='guest'?'Snapshots/s':'Ticks/s']:Math.round(ticks*k),[mode==='guest'?'KiB/s in':'Step ms']:mode==='guest'?(total*k/1024).toFixed(1):(ms/ticks).toFixed(3)}
   draws=ticks=ms=total=0;since=now
  }
  const angle=a=>a<0?'Auto':Math.round(a*360/1024)%360+'°'
  const values={steer:angle(move.a)+(move.boost?' · boost':''),bot:bots+' bots',unpack:players+' players',turn:s[b+8]+'% energy',heading:angle(s[b+5]),grow:s[b+3]+' points',winner:s[b+1]?'Crashed':'In play',spawn:'Life '+s[b+12],render:'Frame '+s[0],packet:mode==='solo'?'Offline':mode==='guest'?'On host':outgoing+' B'}
  batch.push({tick:s[0],t:Date.now(),mode,engine:native?'Native':'Wasm',rates,values,active:[...new Set(active)],events,paths,energy:s[b+8],score:s[b+3],payload:bytes,transport:mode==='solo'?'Solo':usingRelay||[...peers.values()].some(x=>x.link.relay)?'Relay':'WebRTC'})
  prev=snap;turns=submitted=0
  if(now>=next||batch.length>=5){
   if(!send({batch}))idle()
   batch=[];outgoing=0;next=now+95
  }
 }
 const stream={sample(...args){try{sample(...args)}catch{idle()}},remote(){turns++},sent(m){submitted++;move=m},paint(){draws++},hud(){}}
 window.addEventListener('message',e=>{
  if(e.origin!==here||!e.source||e.data?.love!==1||e.data?.project!=='snake')return
  if(e.source!==viewer&&e.source!==window.opener)return
  if(e.data.observe===true){viewer=e.source;connect()}
  else if(e.source===viewer&&e.data.observe===false)idle()
 })
 $('systemToggle').onclick=()=>{
  if(native){
   bridge.postMessage({op:'atlas'}).then(()=>{observingNative=true;connect()})
   return
  }
  if(viewer&&!viewer.closed){viewer.focus();return}
  viewer=window.open(other,'_blank','popup,width=1310,height=860')
  if(!viewer)toast('Allow pop-ups to open Love Atlas')
 }
 if(window.opener&&new URLSearchParams(location.search).get('atlas')==='solo'){
  viewer=window.opener
  send({status:'ready'})
  if(!joining)queueMicrotask(()=>begin('solo'))
 }
 return {entered(){if(native&&observingNative){connect();return}if(viewer&&!viewer.closed){send({status:'playing'});if(performance.now()<until)connect()}},leave(){send({status:'menu'});idle()}}
})()
