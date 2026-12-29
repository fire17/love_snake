'use strict'
const $=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const pretty=s=>String(s).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[._]/g,' ').replace(/^./,c=>c.toUpperCase())
const sym={
 code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',open:'M3 5h7l2 3h9v11H3zM3 11h18',
 spark:'M10 3q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9M19 2v6m-3-3h6',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
 right:'M4 12h16m-6-6 6 6-6 6',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 request:'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',plan:'M10 2h5v5h-5zM2 16h6v6H2zM16 16h6v6h-6zM5 16v-5h14v5M12 7v4',
 mock:'M9 3h6m-5 0v6L4 19q-1 2 1 2h14q2 0 1-2L14 9V3m-7 12h10',
 live:'M1 13h6l3-9 4 16 4-10 2 3h3',box:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M8 4l9 5',
 eye:'M1 12q11-16 22 0-11 16-22 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 fan:'M11 10C-1 6 14-4 14 9M14 11c4-12 14 3 1 3m-2 0c12 5-3 14-3 1m-1-2c-4 12-14-3-1-3 M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 user:'M4 3l16 9-7 1 4 7-3 1-4-7-5 5z',screen:'M3 4h18v13H3zM8 21h8m-4 0v-4',relay:'M4 20a12 12 0 0 1 0-16M20 20a12 12 0 0 0 0-16M8 17A7 7 0 0 1 8 7m8 0a7 7 0 0 1 0 10M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
 bot:'M5 7h14q2 0 2 3v8q0 2-2 2H5q-2 0-2-2v-8q0-3 2-3M12 7V3m-2 0h4M8 12v2m8-2v2M3 13H1m20 0h2',
 people:'M3 20v-2q0-5 6-5t6 5v2M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0m11-3q6 3 0 6m1 4q5 1 4 6',
 port:'M3 12h14m-5-5 5 5-5 5m8-14v18',enter:'M8 5l7 7-7 7',
 pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13M9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
}
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+(sym[k]||sym.box)+'"/></svg>'
for(const i of document.querySelectorAll('[data-icon]'))i.innerHTML=icon(i.dataset.icon)
$('import').innerHTML=icon('open')
const palettes=['#80e7c5','#bfa7ff','#89bcff','#ff889f','#f9cb83','#8fddec','#e5acff']
const kinds=[['request','Request'],['plan','Architecture'],['mock','Simulation'],['live','Live']]
const from64=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0))
const call=kernel(from64(library.wasm)),compile=text=>call('love_plan',text)
const dispatch=async(group,msg)=>call('love_deliver',msg)
const low=matchMedia('(prefers-reduced-motion: reduce)').matches
let project='',plan,text,stage='plan',parents=[],focus='',which=0,chosen=false,zoom=1,pan=[0,0],fit=1,model,run,mockState=[],realState=[],caseList=[],currentId=0
const nativeView=location.protocol==="file:"&&location.hash==="#native"
let game=window.opener,frames=[],held=null,position=0,connection='Waiting for game',lastPacket=0,watching=false,lastValues={},active=new Set(),rolling=0
const meta=()=>library.projects[project]||{},integrated=()=>!!meta().target
const parent=id=>plan.services.find(s=>s.name===id)?.process
const svc=id=>plan.services.find(s=>s.name===id)
const car=()=>plan.inputs[which]
const story=()=>plan.requests.find(s=>s.target===car().name)?.text
const fullName=id=>meta().labels?.[id]||pretty(id)
const features=g=>plan.services.filter(s=>s.process===g)
const getMode=()=>stage==='mock'?{...plan,services:plan.services.map(s=>plan.mocks.find(m=>m.name===s.name)||s)}:plan
const nowFrame=()=>held?held[position]:frames.at(-1)
const sim=()=>stage==='mock'||stage==='live'&&!integrated()
const gameLive=()=>stage==='live'&&integrated()
const cap=t=>'<div class="cap">'+safe(t)+'</div>'
const why=id=>plan.purposes.find(p=>p.target===id)?.text||meta().about?.[id]||''
const symbol=id=>Object.hasOwn(meta().icons||{},id)?meta().icons[id]:({input:'port',output:'eye',group:'box',service:'code',step:'live'}[model?.nodes.find(n=>n.id===id)?.kind]||'box')
const colors=id=>palettes[(groups(plan).indexOf(parent(id)||id)+7)%7]
function reach(input){
 let roots=[input],seen=new Set(),hits=new Set()
 while(roots.length){
  const t=roots.shift()
  if(seen.has(t))continue
  seen.add(t)
  for(const s of plan.services.filter(s=>s.trigger===t)){
   hits.add(s.name);hits.add(s.process)
   for(const op of s.steps)if(['set','emit'].includes(op.kind))roots.push(op.name)
  }
 }
 return hits
}
function children(){
 const nodes=[],edges=[]
 const add=(id,label,kind,tag,c,level=0)=>{if(!nodes.some(n=>n.id===id))nodes.push({id,label,kind,tag,c,level})}
 const join=(a,b,t)=>{if(a&&b&&a!==b&&!edges.some(e=>e.a===a&&e.b===b))edges.push({a,b,t})}
 const [group,service]=parents
 const p=getMode()
 if(service){
  const s=p.services.find(s=>s.name===service)
  add('$in',s.trigger,'input','Incoming',palettes[0])
  s.steps.forEach((op,i)=>{
   const id='$'+i
   add(id,op.kind==='when'?'Guard':op.name,'step',op.kind+' · L'+op.line,colors(service),i+1)
   join(i?'$'+(i-1):'$in',id,op.kind)
  })
 }else if(group){
  for(const s of p.services.filter(s=>s.process===group)){
   add(s.name,fullName(s.name),'service',s.trigger,colors(group),1)
   const inside=p.services.find(q=>q.process===group&&q.steps.some(op=>['emit','set'].includes(op.kind)&&op.name===s.trigger))
   if(inside)join(inside.name,s.name,s.trigger)
   else{
    const id=':'+s.trigger
    add(id,s.trigger,'input','Input',palettes[0])
    join(id,s.name,s.trigger)
   }
   for(const op of s.steps.filter(o=>['set','emit'].includes(o.kind))){
    if(p.services.some(q=>q.process===group&&q.trigger===op.name))continue
    add('>'+op.name,op.name,'output',op.kind==='set'?'XO state':'Output',palettes[4],2)
    join(s.name,'>'+op.name,op.name)
   }
  }
 }else{
  for(const g of groups(p))add(g,fullName(g),'group',features(g).length+' service'+(features(g).length===1?'':'s'),colors(g))
  for(const r of p.routes)join(parent(r.sender),parent(r.receiver),r.signal)
 }
 const todo=new Set(nodes.map(n=>n.id))
 for(let times=0;todo.size&&times<nodes.length;times++){
  const ready=[...todo].filter(id=>!edges.some(e=>e.b===id&&todo.has(e.a)))
  if(!ready.length)ready.push([...todo][0])
  for(const id of ready){
   const n=nodes.find(n=>n.id===id)
   for(const e of edges.filter(e=>e.b===id&&!todo.has(e.a)))n.level=Math.max(n.level,1+nodes.find(a=>a.id===e.a).level)
   todo.delete(id)
  }
 }
 return {nodes,edges}
}
function mapKey(id){return model.nodes.find(n=>n.id===id)}
function transform(smooth=false){
 const scene=$('scene')
 scene.style.transition=smooth&&!low?'transform .27s ease':'none'
 scene.style.transform='translate('+pan[0]+'px,'+pan[1]+'px) scale('+(fit*zoom)+')'
 $('locator').textContent=['PROCESS','SERVICE','INSTRUCTION'][parents.length]+'  /  '+Math.round(zoom*100)+'%'
}
function layout(){
 const surface=$('surface'),w=surface.clientWidth,h=surface.clientHeight
 const {nodes,edges}=model,max=Math.max(...nodes.map(n=>n.level))
 const rows=Array.from({length:max+1},(_,l)=>nodes.filter(n=>n.level===l))
 const breadth=Math.max(...rows.map(g=>g.length))
 const vertical=w<490&&max<5&&breadth<=3
 const dx=vertical?183:251,dy=vertical?166:181
 const width=vertical?(breadth-1)*dx+170:max*dx+196
 const height=vertical?max*dy+170:(breadth-1)*dy+174
 fit=Math.max(.55,Math.min(1.35,w/width,h/height))
 rows.forEach((members,i)=>members.forEach((n,j)=>{
  const k=j-(members.length-1)/2
  n.x=(vertical?k:i-max/2)*dx;n.y=(vertical?i-max/2:k)*dy-21
 }))
 $('edges').innerHTML=edges.map(({a,b,t},i)=>{
  const u=mapKey(a),v=mapKey(b),midX=(u.x+v.x)/2,midY=(u.y+v.y)/2
  const d='M'+u.x+' '+u.y+' C'+(vertical?[u.x,midY,v.x,midY]:[midX,u.y,midX,v.y]).join(' ')+' '+v.x+' '+v.y
  return '<g id="edge'+i+'"><title>'+safe(t)+'</title><path d="'+d+'" fill="none" stroke="#090d16" stroke-width="10"/><path class="road" d="'+d+'" stroke="'+u.c+'"/><path d="M-4 -5L2 0L-4 5" transform="translate('+midX+' '+midY+') rotate('+(Math.atan2(v.y-u.y,v.x-u.x)*180/Math.PI)+')" fill="none" stroke="'+u.c+'" stroke-width="2.5"/><circle fill="#fff" r="4" opacity="0"><animateMotion path="'+d+'" dur=".85s" begin="indefinite"/><animate attributeName="opacity" dur=".85s" values="0;1;1;0" begin="indefinite"/></circle></g>'
 }).join('')
 $('stations').innerHTML=nodes.map(n=>'<div class="station" data-id="'+safe(n.id)+'" style="--tone:'+n.c+';left:'+n.x+'px;top:'+n.y+'px"><button class="orb" aria-label="'+safe(n.label)+'">'+icon(symbol(n.id))+'</button>'+(n.kind==='group'||n.kind==='service'?'<button class="into" title="Look inside" aria-label="Inside '+safe(n.label)+'">+</button>':'')+'<strong>'+safe(n.label)+'</strong><small></small></div>').join('')
 for(const el of $('stations').children){
  el.onclick=e=>{if(moved)return;const id=el.dataset.id;if(e.target.closest('.into')||id===focus)inside(id);else pick(id)}
  el.ondblclick=()=>inside(el.dataset.id)
 }
 transform();highlight()
}
function highlight(animate=false){
 const relevant=reach(car().name)
 const timed=gameLive()?!!nowFrame():!!run
 for(const el of $('stations').children){
  const id=el.dataset.id,n=mapKey(id)
  el.classList.toggle('selected',id===focus)
  el.classList.toggle('hit',timed&&active.has(id)&&!held)
  el.classList.toggle('inactive',chosen&&!timed&&n.kind!=='input'&&n.kind!=='output'&&!id.startsWith('$')&&!relevant.has(id))
  const v=lastValues[id]??n.tag
  if(el.lastChild.textContent!==String(v))el.lastChild.textContent=v
 }
 model.edges.forEach((e,i)=>{
  const g=$('edge'+i),moving=active.has(e.a)&&active.has(e.b)
  g.classList.toggle('inactive',timed?!moving:chosen&&!parents.length&&!(relevant.has(e.a)&&relevant.has(e.b)))
  if(animate&&moving&&!held&&!low)for(const a of g.querySelectorAll('animateMotion,animate'))a.beginElement?.()
 })
}
function pick(id){focus=id;highlight();detail()}
function inside(id=focus){
 const n=mapKey(id)
 if(!n||!['group','service'].includes(n.kind)){if(n)pick(id);return}
 parents.push(id)
 const first=parents.length===1?features(id).find(s=>active.has(s.name)||reach(car().name).has(s.name))||features(id)[0]:null
 focus=first?.name||'$0'
 drawMap()
}
function up(){if(parents.length){focus=parents.pop();drawMap()}else reset()}
function reset(){pan=[0,0];zoom=1;transform(true)}
function drawMap(){
 model=children()
 if(!mapKey(focus))focus=model.nodes.find(n=>n.kind==='group'||n.kind==='service')?.id||model.nodes[0].id
 $('crumbs').innerHTML=[plan.title,...parents.map(fullName)].map((t,i)=>'<button data-depth="'+i+'">'+safe(t)+'</button>').join(' / ')
 for(const el of $('crumbs').children)el.onclick=()=>{while(parents.length>+el.dataset.depth)up();reset()}
 zoom=1;pan=[0,0];layout();detail()
 if(!low)$('stations').animate([{opacity:.2},{opacity:1}],{duration:240})
}

let moved=false,momentum=0
function scale(k,x=0,y=0){
 const next=zoom*k
 if(next<.75&&parents.length){up();momentum=Date.now()+370;return}
 if(next>1.58&&parents.length<2){
  const near=model.nodes.filter(n=>['group','service'].includes(n.kind)).sort((a,b)=>Math.hypot(a.x*zoom*fit+pan[0]-x,a.y*zoom*fit+pan[1]-y)-Math.hypot(b.x*zoom*fit+pan[0]-x,b.y*zoom*fit+pan[1]-y))[0]
  if(near){inside(near.id);momentum=Date.now()+370;return}
 }
 const f=Math.max(.18,Math.min(3.2,next))/zoom
 pan=[x+(pan[0]-x)*f,y+(pan[1]-y)*f];zoom*=f;transform()
}
const track=new Map(),surface=$('surface')
surface.addEventListener('wheel',e=>{
 e.preventDefault()
 if(Date.now()<momentum)return
 const r=surface.getBoundingClientRect()
 scale(Math.exp(-Math.max(-110,Math.min(110,e.deltaY))*.004),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
},{passive:false})
surface.onpointerdown=e=>{if(!track.size)moved=false;track.set(e.pointerId,[e.clientX,e.clientY]);if(!e.target.closest('.station'))surface.setPointerCapture(e.pointerId)}
surface.onpointermove=e=>{
 const pt=track.get(e.pointerId)
 if(!pt)return
 const dx=e.clientX-pt[0],dy=e.clientY-pt[1]
 if(!moved&&Math.abs(dx)+Math.abs(dy)<5)return
 moved=true
 if(track.size===2){
  const a=[...track.values()].find(v=>v!==pt),r=surface.getBoundingClientRect()
  if(Date.now()>momentum)scale(Math.max(1,Math.hypot(e.clientX-a[0],e.clientY-a[1]))/Math.max(1,Math.hypot(pt[0]-a[0],pt[1]-a[1])),(a[0]+pt[0])/2-r.left-r.width/2,(a[1]+pt[1])/2-r.top-r.height/2)
 }else{pan[0]+=dx;pan[1]+=dy;transform()}
 track.set(e.pointerId,[e.clientX,e.clientY])
}
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>track.delete(e.pointerId))
$('in').onclick=()=>{if(['group','service'].includes(mapKey(focus)?.kind))inside();else scale(1.3)}
$('out').onclick=()=>{if(zoom>1.02)reset();else if(parents.length)up();else scale(.8)}
$('home').onclick=()=>{parents=[];focus=meta().center;drawMap()}
window.onresize=()=>{if(model)layout()}
window.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();$('query').focus();return}
 if(/INPUT|SELECT|TEXTAREA/.test(e.target.nodeName))return
 if(e.key==='Escape')up()
 if(e.key==='+'||e.key==='=')$('in').click()
 if(e.key==='-')$('out').click()
}
function terrain(){
 let svg=''
 for(const [cx,cy,r] of [[20,48,2],[906,765,3],[1034,99,6]]){
  for(let j=0;j<18;j++){
   let d=''
   for(let k=0;k<=180;k++){
    const a=k*Math.PI/90,b=(65+j*13)*(1+.11*Math.sin(r*a+j*.05)+.12*Math.cos(3*a)+.06*Math.sin(5*a))
    d+=(k?'L':'M')+(cx+1.26*b*Math.cos(a)).toFixed(1)+' '+(cy+b*Math.sin(a)).toFixed(1)
   }
   svg+='<path d="'+d+'" fill="none" stroke="#8298bb" stroke-width="'+(j%5===0?1:.46)+'"/>'
  }
 }
 $('terrain').innerHTML=svg
}
function infoOf(id){
 const s=svc(id)
 if(s)return why(id)||'When '+s.trigger+' arrives, '+s.steps.map(o=>o.kind+' '+o.name).join(', ')+'.'
 if(why(id))return why(id)
 const list=features(id)
 return list.length?'Handles '+[...new Set(list.map(s=>s.trigger))].join(', ')+' through '+list.map(s=>fullName(s.name)).join(', ')+'.':''
}
function sub(id,tag,label){
 return '<button class="sub" data-place="'+safe(id)+'" style="--tone:'+colors(id)+'"><i>'+icon(symbol(id))+'</i><span><b>'+safe(label||fullName(id))+'</b><small>'+safe(tag)+'</small></span>'+icon('enter')+'</button>'
}
function jump(id,deep=false){
 const g=parent(id)
 if(g){parents=deep?[g,id]:[g];focus=deep?'$0':id}
 else if(groups(plan).includes(id)){parents=deep?[id]:[];focus=deep?features(id)[0].name:id}
 else return
 drawMap()
}
function detail(){
 const n=mapKey(focus)
 if(!n)return
 const id=parents[1]||focus,a=getMode().services.find(s=>s.name===id)
 const title=n.kind==='group'?'Process':n.kind==='service'?'Service':n.kind==='step'?'Instruction':'Signal'
 const origin=Object.hasOwn(meta().code||{},id)?meta().code[id]:null
 let html=cap(title+(a?'  /  '+a.process:''))+'<h2 style="color:'+n.c+'">'+safe(n.label)+'</h2>'
 if(n.kind==='step'&&a)html+='<pre>'+safe(text.split('\n')[a.steps[+focus.slice(1)].line-1]?.trim())+'</pre>'
 html+='<p>'+safe(infoOf(id)||'Follow the connection to see how this value is used.')+'</p>'
 if(n.kind==='group'||n.kind==='service')html+='<button id="inside">'+icon('fit')+' Look inside</button>'
 if(origin&&stage!=='mock')html+=' <button id="viewCode">'+icon('code')+' Source</button>'
 html+='<div id="summary"></div>'
 if(origin&&stage!=='mock')html+='<div id="impl" class="rule" '+(parents.length<2?'hidden':'')+'>'+cap(origin.file+' · '+origin.line)+'<pre>'+safe(origin.code)+'</pre></div>'
 if(n.kind==='group'){
  const list=features(id)
  html+='<div class="rule">'+cap('Inside · '+list.length)+list.map(s=>sub(s.name,'on '+s.trigger)).join('')+'</div>'
 }else if(a){
  html+='<div class="rule">'+cap((a.mock?'Mock':'Implementation')+' · '+a.name+' · L'+a.line)+'<pre>'+safe([a.line,...a.steps.map(o=>o.line)].map(i=>text.split('\n')[i-1]).join('\n'))+'</pre></div>'
  const next=[...new Set(plan.routes.filter(r=>r.sender===a.name&&r.receiver).map(r=>r.receiver))]
  if(next.length)html+=cap('Downstream')+next.map(k=>sub(k,svc(k).trigger)).join('')
 }else{
  const near=plan.routes.filter(r=>r.signal===n.label)
  html+=near.map(r=>[r.sender,r.receiver].filter(Boolean).map(k=>sub(k,svc(k).process)).join('')).join('')
 }
 const requests=plan.inputs.filter(i=>[...reach(i.name)].includes(id))
 if(requests.length)html+='<div class="rule">'+cap('Linked requests')+requests.map(i=>'<button class="logrow" data-request="'+plan.inputs.indexOf(i)+'">'+safe(plan.requests.find(t=>t.target===i.name)?.text||i.name+' · inferred from input')+'</button>').join('')+'</div>'
 $('detail').innerHTML=html
 for(const b of $('detail').querySelectorAll('[data-place]'))b.onclick=()=>jump(b.dataset.place)
 for(const b of $('detail').querySelectorAll('[data-request]'))b.onclick=()=>{which=+b.dataset.request;chosen=true;mode('request')}
 if($('inside'))$('inside').onclick=()=>inside()
 if($('viewCode'))$('viewCode').onclick=()=>{$('impl').hidden=!$('impl').hidden}
 summary()
}
function summary(){
 const id=parents[1]||focus,val=lastValues[id]
 if($('summary'))$('summary').innerHTML=val!=null?'<p class="passed">'+safe(val)+'</p>':''
}
function answer(t){$('response').hidden=false;$('reply').textContent=t}
$('dismiss').onclick=()=>$('response').hidden=true
function fields(name){
 const q=plan.inputs.find(i=>i.name===name)
 return typeof q.value==='object'?JSON.stringify(q.value).replaceAll('"',''):String(q.value)
}
function control(){
 let html=''
 if(stage==='request'){
  html=cap('Intent · '+plan.inputs.length)+'<h1>'+safe(plan.title)+'</h1><p>Select a request to trace its proposed route.</p>'
  html+=plan.inputs.map((i,j)=>'<button class="request '+(which===j?'active':'')+'" data-index="'+j+'"><i>'+icon('request')+'</i><span>'+safe(plan.requests.find(r=>r.target===i.name)?.text||'Input '+i.name+' · original request unknown')+'</span></button>').join('')
  html+='<div class="row"><button class="go" id="next">See design '+icon('right')+'</button></div>'
 }else if(stage==='plan'){
  html=cap('Proposed architecture')+'<h1>'+safe(plan.title)+'</h1><p>'+safe(chosen?story()||'From input '+car().name:meta().description||groups(plan).length+' processes and '+plan.services.length+' services. Explore a process, then its event rules.')+'</p>'
  html+='<div class="row"><button class="go" id="next">'+icon('mock')+' Simulate</button><button id="brief">'+icon('request')+' '+plan.inputs.length+' inputs</button></div>'
  html+='<div class="hint">'+groups(plan).length+' processes · '+plan.services.length+' services · '+plan.tests.length+' checks</div>'
 }else if(gameLive()){
  html=cap('Observed · '+plan.title)+'<div id="connect"></div><div id="observed" hidden><div class="chart" id="rates"></div><canvas id="past" width="564" height="376"></canvas><div class="row"><button id="hold">Hold</button><input aria-label="Recorded frame" type="range" id="seek" min="0" max="1"><small id="tick"></small></div><div id="details" class="hint"></div><div id="events"></div></div>'
 }else{
  const preview=stage==='mock'
  const gaps=plan.services.filter(s=>s.mock)
  const label=preview?(plan.mocks.length||gaps.length?'Mock simulation':'Isolated simulation'):'Running locally'
  html=cap(label)+'<h2>'+safe(plan.title)+'</h2>'
  if(!preview&&gaps.length)html+='<p class="bad">Waiting for real implementations of '+safe(gaps.map(s=>s.name).join(', '))+'.</p>'
  else html+='<form id="fire"><div class="row"><select id="stimulus" aria-label="Input">'+plan.inputs.map((item,i)=>'<option value="'+i+'" '+(i===which?'selected':'')+'>'+safe(item.name)+'</option>').join('')+'</select><button>Send '+icon('right')+'</button></div><div class="row"><input aria-label="Input value" id="payload" value="'+safe(fields(car().name))+'"><button type="button" id="clear">Reset</button></div></form>'
  html+='<div id="receipt"></div><div id="cases"></div><div class="row"><button id="next">'+(preview?'See live':'Simulate')+' '+icon('right')+'</button></div>'
 }
 $('control').innerHTML=html
 if($('next'))$('next').onclick=()=>mode(({request:'plan',plan:'mock',mock:'live',live:'mock'})[stage])
 if($('brief'))$('brief').onclick=()=>mode('request')
 for(const el of $('control').querySelectorAll('[data-index]'))el.onclick=()=>{
  which=+el.dataset.index;chosen=true;const first=plan.services.find(s=>s.trigger===car().name)
  if(first)jump(first.process)
  control();highlight()
 }
 if($('fire')){
  $('stimulus').onchange=()=>{which=+$('stimulus').value;$('payload').value=fields(car().name)}
  $('fire').onsubmit=e=>{e.preventDefault();fire()}
  $('clear').onclick=()=>{if(stage==='mock')mockState=[];else realState=[];run=null;active.clear();lastValues={};$('receipt').textContent='State reset';highlight();summary()}
 }
 if(gameLive())liveControls()
}

async function fire(){
 const view=getMode(),preview=stage==='mock',id=currentId
 if(!$('payload'))return
 try{
  const v=$('payload').value.trim()
  if(typeof car().value!=='object'&&!/^-?\d+$/.test(v))throw Error('Use a whole number')
  const event={name:car().name,value:v.startsWith('{')?literal(v):Number(v)}
  const result=await propagate(view,preview?mockState:realState,event,dispatch)
  if(id!==currentId)return
  run=result
  if(preview)mockState=result.states;else realState=result.states
  mark(result.trace.map(x=>x.service),Object.fromEntries(result.trace.map(x=>[x.service,x.stopped?'Guard stopped':x.effects.map(e=>displayValue(e.value)).join(' · ')])))
  $('receipt').innerHTML='<div class="rule">'+cap((preview?'Sandbox':'Local runtime')+' · '+result.trace.length+' deliveries')+
   result.trace.map(x=>'<button class="logrow" data-path="'+x.service+'"><span>'+x.service+' ← '+safe(displayValue(x.event.value))+'</span><small>'+safe(lastValues[x.service])+'</small></button>').join('')+
   result.states.concat(result.outputs).map(o=>'<div class="hint">'+safe(o.name)+' = '+safe(displayValue(o.value))+'</div>').join('')+'</div>'
  for(const b of $('receipt').querySelectorAll('button'))b.onclick=()=>jump(b.dataset.path)
  highlight(true);summary()
 }catch(e){answer(e.message)}
}
function mark(ids,values){
 active=new Set(ids);lastValues={...values}
 for(const id of ids){
  const p=parent(id)
  if(p){active.add(p);lastValues[p]=values[id]}
 }
 for(const n of model.nodes)if(n.kind==='output'||n.kind==='input')if(ids.some(id=>svc(id)?.trigger===n.label||svc(id)?.steps.some(o=>o.name===n.label)))active.add(n.id)
}
async function compare(id){
 try{
  const results=await suite(getMode(),dispatch)
  const both=stage==='mock'&&plan.mocks.length?await suite(plan,dispatch):null
  if(id!==currentId)return
  caseList=results
  $('cases').innerHTML='<div class="rule">'+cap('Checks · '+results.filter(r=>r.pass).length+' / '+results.length)+results.map((r,i)=>'<button class="logrow" data-case="'+i+'"><span>'+safe(plan.tests[i].input.name)+' '+safe(displayValue(plan.tests[i].input.value))+' → '+safe(r.name)+'</span><small class="'+(r.pass?'passed':'bad')+'">'+(r.pass?'✓ '+r.actual:'Got '+(r.actual??'∅')+' · expected '+r.wanted)+(both&&r.actual!==both[i].actual?' · real '+(both[i].actual??'∅'):'')+'</small></button>').join('')+'</div>'
  for(const el of $('cases').querySelectorAll('button'))el.onclick=()=>{
   const t=plan.tests[+el.dataset.case].input
   which=plan.inputs.findIndex(i=>i.name===t.name)
   $('stimulus').value=which;$('payload').value=JSON.stringify(t.value).replaceAll('"','')
   if(stage==='mock')mockState=[];else realState=[]
   fire()
  }
 }catch(e){if(id===currentId)answer(e.message)}
}
function mode(next){
 if(!kinds.some(([k])=>k===next))return
 currentId++;stage=next;run=null;active=new Set();lastValues={}
 for(const btn of $('modes').children)btn.classList.toggle('active',btn.dataset.mode===stage)
 if(next==='request'){chosen=true;parents=[];focus=plan.services.find(s=>s.trigger===car().name)?.process}
 if(gameLive())watch(true);else if(watching)watch(false)
 $('rail').scrollTop=0;control();drawMap()
 if(sim()&&$('fire')){compare(currentId);if(stage==='mock')fire()}
}
function watch(on){
 watching=on
 if(game&&!game.closed)try{game.postMessage({love:1,project:'snake',observe:on},location.origin==='null'?'*':location.origin)}catch{}
}
window.addEventListener('pagehide',()=>watch(false))
setInterval(()=>{
 if(!gameLive()||!watching)return
 if(game?.closed||lastPacket&&Date.now()-lastPacket>4500){connection=game?.closed?'Game closed':'No fresh frames';lastPacket=0;updateConnection()}
 watch(true)
},1700)
window.addEventListener('message',e=>{
 if(!(nativeView&&e.source===window)&&(e.origin!==location.origin||!game||e.source!==game)||e.data?.love!==1||e.data.project!=='snake'||!gameLive())return
 const {status,batch}=e.data
 if(status){connection=status==='menu'?'Choose a mode in the game':'Connecting';if(status==='menu'){frames=[];held=null;active.clear();lastValues={};highlight();summary();$('observed').hidden=true}updateConnection();return}
 if(!Array.isArray(batch)||!batch.length||batch.length>6)return
 lastPacket=Date.now()
 for(const f of batch){
  if(!f.values||!Array.isArray(f.paths)||!Array.isArray(f.active))continue
  frames.push(f)
  while(frames.length>380||f.t-frames[0].t>12000)frames.shift()
 }
 if(!frames.length)return
 const last=frames.at(-1)
 connection=pretty(last.mode)+' · '+last.engine+' · '+last.transport
 updateConnection()
 if(!held)paintFrame()
})
function updateConnection(){
 const el=$('connect');if(!el||el.dataset.label===connection)return
 el.dataset.label=connection
 el.innerHTML='<div class="row"><h3>'+safe(connection)+'</h3><button class="go" id="openGame">'+(game&&!game.closed?'Show game':'Launch game')+' ↗</button></div>'
 if(nativeView){$('openGame').remove();return}
 $('openGame').onclick=()=>{
  if(game&&!game.closed){game.focus();return}
  frames=[];held=null
  game=window.open('index.html?atlas=solo','_blank','popup,width=920,height=730')
  if(!game){answer('Allow this site to open the game window.');return}
  connection='Waiting for game';updateConnection()
 }
}
function holdAt(index){
 if(!frames.length)return
 if(!held)held=frames.slice()
 position=Math.min(held.length-1,Math.max(0,index))
 paintFrame()
}
function liveControls(){
 updateConnection()
 $('hold').onclick=()=>{if(held){held=null;paintFrame()}else holdAt(frames.length-1)}
 $('seek').onpointerdown=()=>{if(!held)holdAt(frames.length-1)}
 $('seek').oninput=e=>holdAt(+e.target.value)
 if(nowFrame())paintFrame()
}
function paintFrame(){
 const list=held||frames,f=nowFrame()
 if(!f||!$('observed'))return
 $('observed').hidden=false
 $('hold').textContent=held?'Live':'Hold'
 $('seek').max=list.length-1;$('seek').value=held?position:list.length-1
 $('tick').textContent='#'+f.tick
 $('rates').innerHTML=Object.entries(f.rates).map(([k,v])=>'<span>'+safe(k)+'<strong>'+safe(v)+'</strong></span>').join('')
 $('details').textContent=(held?'Recorded · ':'')+f.score+' pts · '+f.energy+'% energy'+(f.mode==='guest'?' · Host internals unavailable':'')+(f.events.length?' · '+f.events.map(e=>e.text).join(', '):'')
 mark(f.active,f.values);lastValues[meta().center]=(f.mode==='guest'?'Remote · ':'')+'Tick '+f.tick
 if(f.mode==='guest')active.delete(meta().center)
 highlight(Date.now()-rolling>890)
 if(Date.now()-rolling>890)rolling=Date.now()
 summary()
 const c=$('past').getContext('2d');c.clearRect(0,0,564,376);c.lineCap=c.lineJoin='round'
 for(const [col,mine,dead,x,y,...points] of f.paths){
  c.strokeStyle=['#dcff57','#ff638b','#55f5d5','#c198ff','#ffae53','#77baff','#ff81de','#84ed80'][col]
  c.lineWidth=mine?8:5;c.beginPath();c.moveTo(x*.0235,y*.0235)
  if(!dead)for(let j=0;j<points.length;j+=2)c.lineTo(points[j]*.0235,points[j+1]*.0235)
  c.stroke();c.beginPath();c.arc(x*.0235,y*.0235,mine?10:4,0,Math.PI*2)
  if(mine)c.strokeStyle='white'
  c.lineWidth=3;c.stroke()
 }
 const events=[]
 for(let i=list.length-1;i>=0&&events.length<4;i--)for(const e of list[i].events)events.push({f:list[i],e})
 const el=$('events')
 const key=events.map(a=>a.f.t).join(',')
 if(el.dataset.key!==key){
  el.dataset.key=key
  el.innerHTML=events.map(({f,e})=>'<button class="logrow"><span>'+safe(e.text)+'</span><small>#'+f.tick+'</small></button>').join('')
  Array.from(el.children).forEach((b,i)=>b.onclick=()=>{
   const slot=(held||frames).indexOf(events[i].f)
   if(slot<0)return
   holdAt(slot);jump(events[i].e.id)
  })
 }
}

const termsById={LoveEngine:['love engine','loveengine','מנוע','לאב אנג','לב אנג','lav engine','love אנג','lav אנג','לאב אינג','לאב אנז','לב אינג'],turn:['boost','בוסט','אנרגיה','תנועה','movement'],winner:['contact','collision','התנגשות','התנגש','נפגע'],grow:['eat','food','score','אוכל','נקודות'],spawn:['respawn','return','חזרה'],bot:['bots','בוט'],Room:['multiplayer','חדר'],render:['ציור','מסך','drawing'],steer:['control','היגוי','keyboard'],packet:['network','רשת']}
const catalog=()=>groups(plan).map(g=>({name:g,summary:infoOf(g),services:features(g).map(s=>({name:s.name,does:infoOf(s.name)}))}))
function navigate(q){
 const heb=/[\u0590-\u05ff]/.test(q),l=q.toLowerCase().replace(/['’‘\u05f3]/g,'')
 let place='',score=0
 const explain=heb?'התחברויות ומדדים זמינים בתצוגה החיה.':'Choose Live to see measured activity.'
 if(/zoom out|go back|חזור|חזרה למפה|החוצה/.test(l)){up();return heb?'חזרתי רמה אחת.':'One level up.'}
 if(/overview|the whole|כל המפה|מבט על/.test(l)){$('home').click();return plan.title}
 if(/simulation|simulate|mock|סימול|מוק/.test(l))mode('mock')
 else if(/live|בפועל|בזמן אמת/.test(l))mode('live')
 else if(/request|בקשה/.test(l))mode('request')
 else if(/architecture|ארכיטקטור/.test(l))mode('plan')
 for(const item of catalog().flatMap(g=>[g,...g.services])){
  const id=item.name
  const names=[id.toLowerCase(),fullName(id).toLowerCase(),...(integrated()&&Object.hasOwn(termsById,id)?termsById[id]:[])]
  for(const n of names)if(l.includes(n)&&n.length>score){score=n.length;place=id}
 }
 if(!place&&/zoom in|inside|deeper|פנימה|בתוכו|בפנים|לעומק|source|קוד/.test(l))place=parents[1]||focus
 if(!place&&/simulation|simulate|mock|סימול|מוק|live|בפועל|בזמן אמת|request|בקשה|architecture|ארכיטקטור/.test(l))return plan.title+' · '+kinds.find(([k])=>k===stage)[1]
 if(!place)return (heb?'אפשר לשאול על רכיב במפה, למשל ':'Try a component on this map, such as ')+groups(plan).map(fullName).join(' · ')
 const g=parent(place),liveValue=lastValues[place]
 jump(place,true)
 if(integrated()&&place==='LoveEngine'&&heb)return 'זה המנוע שמקדם את הזירה בכל פעימה. הוא מעדכן תנועה ואנרגיה, בודק אוכל, מכריע התנגשויות ומחזיר שחקנים. בחדר משותף המארח מריץ אותו. פתחתי את הפעולות שלו במפה.'+(liveValue?' '+liveValue:'')
 return (heb?'פתחתי את ':'Inside ')+fullName(place)+' · '+infoOf(place)+(liveValue?' · '+liveValue:g?'':' '+explain)
}
$('ask').onsubmit=e=>{e.preventDefault();const q=$('query').value.trim();if(q){answer(navigate(q));$('query').value='';$('query').blur()}}
let talking=false,reader=null
const localVoice=location.hostname==='127.0.0.1'&&location.search.includes('voice=')
const voiceKey=new URLSearchParams(location.search).get('voice')
function post(cmd){
 return fetch('/voice',{method:'POST',headers:{'Content-Type':'application/json','X-Love':voiceKey},body:JSON.stringify(cmd)})
}
async function tool(msg){
 let output={ok:false,why:'Unknown tool'}
 const a=msg.args||{}
 if(msg.name==='explore'&&typeof a.question==='string'&&a.question.length<501){
  const text=navigate(a.question)
  answer(text);output={ok:true,text,project:plan.title,stage,parents,focus,values:lastValues,checks:caseList}
 }
 if(msg.name==='outline')output={project:plan.title,stage,parents,focus,requests:plan.requests,groups:catalog(),values:lastValues}
 return output
}
function stop(){
 if(talking){post({do:'off'}).catch(()=>{});reader?.abort()}
 talking=false;$('mic').classList.remove('on');$('mic').title='RealTalk'
}
async function listen(){
 if(talking)return
 talking=true;$('mic').classList.add('on');$('mic').title='End RealTalk'
 reader=new AbortController()
 try{
  const res=await fetch('/talk',{method:'POST',headers:{'X-Love':voiceKey},signal:reader.signal})
  if(!res.ok)throw Error(await res.text())
  const stream=res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffered=''
  while(talking){
   const {value,done}=await stream.read();if(done)break
   buffered+=value
   const rows=buffered.split('\n');buffered=rows.pop()
   for(const line of rows){
    const msg=JSON.parse(line)
    if(msg.is==='tool')await post({do:'result',id:msg.id,output:await tool(msg)})
    if(msg.is==='problem'){answer(msg.text);if(msg.fatal)stop()}
    if(msg.is==='reply'&&msg.text)answer(msg.text)
    if(msg.is==='ready'&&msg.mode==='talk')answer('RealTalk · '+plan.title)
    if(msg.is==='asked'&&msg.what==='off')stop()
   }
  }
 }catch(e){if(talking)answer(e.message)}
 finally{stop()}
}
$('mic').onclick=()=>{
 if(talking){stop();return}
 $('voiceInfo').innerHTML=localVoice?'<p>Start a RealTalk voice session for this map. It uses your microphone and your RealTalk account. The model can read this project’s outline and current values and navigate the map. Tap the microphone again to stop.</p>':'<p>Voice is available in the local edition on a Mac with RealTalk and Node installed. Open Love Atlas.command in the downloaded folder. You can ask by text here in English or Hebrew.</p><p><a href="Love-Atlas.zip" download>Download local edition ↓</a></p>'
 $('talk').hidden=!localVoice;$('voice').showModal()
}
$('closeVoice').onclick=()=>$('voice').close()
$('talk').onclick=()=>{$('voice').close();listen()}
function loadProject(id,body){
 const p=compile(body)
 if(!p.services.length)throw Error('Add a service to see the map.')
 stop();watch(false);plan=p;text=body;project=id;mockState=[];realState=[];frames=[];held=null;which=0;parents=[];chosen=false;focus=meta().center||groups(plan)[0]
 if(id==='draft')library.projects.draft={title:p.title,source:body}
 $('project').innerHTML=Object.entries(library.projects).map(([k,m])=>'<option value="'+k+'">'+safe(m.title)+'</option>').join('')
 $('project').value=id
 $('response').hidden=true;$('query').placeholder=integrated()?'What is the Love engine?':'Ask about '+fullName(focus)+'…'
 mode(integrated()&&(location.hash==='#live'||nativeView)?'live':'plan')
}
$('project').onchange=e=>{const id=e.target.value;loadProject(id,library.projects[id].source)}
$('edit').onclick=()=>{$('source').value=text;$('error').textContent='';$('editor').showModal()}
$('change').onsubmit=e=>{
 e.preventDefault()
 try{
  const body=$('source').value
  loadProject(body===text?project:'draft',body)
  $('editor').close()
  if(project==='draft')answer('New local design. Save the .love file to keep it. External runtime bindings stay with the original project.')
 }catch(err){$('error').textContent=err.message}
}
$('cancel').onclick=()=>$('editor').close()
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('source').value],{type:'text/plain'}));a.download='design.love';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('import').onclick=()=>$('upload').click()
$('upload').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{if(file.size>32768)throw Error('Choose a file up to 32 KiB.');loadProject('draft',await file.text())}catch(err){answer(err.message)}
 e.target.value=''
}
$('modes').innerHTML=kinds.map(([key,name])=>'<button data-mode="'+key+'">'+icon(key)+name+'</button>').join('')
for(const el of $('modes').children)el.onclick=()=>mode(el.dataset.mode)
terrain()
loadProject('snake',library.projects.snake.source)
