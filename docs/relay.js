'use strict'
// Optional, low-rate playtest path for pairs that cannot open a data channel.
// One non-retained QoS 0 snapshot per room, shared by all relayed guests.
// Treat the public MQTT sandbox as untrusted. Never publish plain game data.
function gameRelay(room,host,onConnection,onError){
 const utf=new TextEncoder(),str=new TextDecoder(),random=n=>crypto.getRandomValues(new Uint8Array(n))
 const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
 const id=hex(random(8)),links=new Map()
 const join=(...parts)=>{
  const bytes=new Uint8Array(parts.reduce((n,x)=>n+x.length,0))
  let p=0;for(const part of parts){bytes.set(part,p);p+=part.length}
  return bytes
 }
 const field=s=>{const b=utf.encode(s);return join([b.length>>8,b.length&255],b)}
 let ws,key,inTopic,outTopic,ended=false,subscribed=false,clock,guestLink,tx=0
 let reading=Promise.resolve(),writing=Promise.resolve(),partial=new Uint8Array(),queued=0
 const prefix='love-snake/v2/'
 function mqtt(type,body){
  if(ended||ws.readyState!==1)return
  let n=body.length,head=[type]
  do{let v=n%128;n=Math.floor(n/128);head.push(n?v|128:v)}while(n)
  ws.send(join(head,body))
 }
 function send(to,msg){
  if(!subscribed||ended||ws.bufferedAmount>24000)return
  const binary=msg instanceof ArrayBuffer
  const data=join(utf.encode(to),[binary?1:0],binary?new Uint8Array(msg):utf.encode(msg))
  const iv=random(12)
  const header=new Uint8Array(8)
  const v=new DataView(header.buffer)
  v.setUint32(0,Math.floor(Date.now()/1000));v.setUint32(4,++tx)
  writing=writing.then(async()=>{
   if(ended)return
   const box=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(outTopic)},key,join(header,data))
   mqtt(48,join(field(outTopic),iv,new Uint8Array(box)))
  }).catch(lost)
  return true
 }
 function makeLink(peer){
  let events={},lastAim='',lastSent=0
  const c={open:true,relay:true,heard:Date.now(),seq:0,
   on(k,f){(events[k]??=[]).push(f);return c},
   emit(k,m){for(const f of events[k]||[])f(m)},
   send(msg){
    if(!c.open||msg instanceof ArrayBuffer)return
    if(!host&&msg.includes('"turn"')){
     const now=performance.now()
     if(now-lastSent<100||(lastAim===msg&&now-lastSent<850))return
     lastSent=now;lastAim=msg
    }
    send(peer,msg)
   },
   close(notify=true){
    if(!c.open)return
    if(notify)send(peer,'bye')
    c.open=false;links.delete(peer);c.emit('close')
   }}
  links.set(peer,c)
  onConnection(c)
  c.emit('open')
  return c
 }
 async function receive(body){
  if(body.length<53||body.length>7400||ended)return
  let b
  try{
   b=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:body.slice(0,12),additionalData:utf.encode(inTopic)},key,body.slice(12)))
  }catch{return}
  if(ended||b.length<25)return
  const view=new DataView(b.buffer)
  if(Math.abs(Date.now()/1000-view.getUint32(0))>90)return
  const seq=view.getUint32(4),peer=str.decode(b.subarray(8,24)),all=peer==='0000000000000000'
  if(!/^[a-f0-9]{16}$/.test(peer)||(!host&&peer!==id&&!all)||(host&&(b[24]||all)))return
  const msg=b[24]?b.slice(25).buffer:str.decode(b.subarray(25))
  let c=host?links.get(peer):guestLink
  if(host&&!c&&links.size<10&&msg.length<300&&msg.startsWith('{"t":"hello"'))c=makeLink(peer)
  if(!c?.open||seq<=c.seq)return
  c.seq=seq;c.heard=Date.now()
  if(msg==='bye')c.close(false)
  else c.emit('data',msg)
 }
 function processPacket(type,b){
  if(type===32){
   if(b.length!==2||b[1])return lost()
   mqtt(130,join([0,1],field(inTopic),[0]))
  }else if(type===144){
   if(b[2]!==0)return lost()
   subscribed=true
   if(!host)guestLink=makeLink(id)
  }else if(type===48&&subscribed){
   const n=(b[0]<<8)+b[1]
   if(n!==inTopic.length||str.decode(b.subarray(2,2+n))!==inTopic||queued>32)return
   queued++
   reading=reading.then(()=>receive(b.subarray(n+2))).catch(()=>{}).finally(()=>queued--)
  }
 }
 function parse(buffer){
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength>65536)return lost()
  partial=join(partial,new Uint8Array(buffer))
  while(partial.length>1){
   let n=0,i=1,m=1,x
   do{
    if(i===partial.length)return
    if(i>3)return lost()
    x=partial[i++];n+=(x&127)*m;m*=128
   }while(x&128)
   if(n>9000)return lost()
   if(partial.length<i+n)return
   const p=partial;partial=p.slice(i+n);processPacket(p[0],p.subarray(i,i+n))
  }
 }
 function close(){
  if(ended)return
  ended=true;clearInterval(clock)
  for(const c of links.values())c.close(false)
  ws?.close()
 }
 function lost(){
  if(ended)return
  close();onError()
 }
 async function start(){
  const digest=async tag=>new Uint8Array(await crypto.subtle.digest('SHA-256',utf.encode(prefix+tag+'/'+room)))
  const namespace=prefix+hex((await digest('topic')).slice(0,16))
  key=await crypto.subtle.importKey('raw',await digest('frame'),'AES-GCM',false,['encrypt','decrypt'])
  if(ended)return
  inTopic=namespace+(host?'/i':'/o')
  outTopic=namespace+(host?'/o':'/i')
  ws=new WebSocket('wss://broker.emqx.io:8084/mqtt','mqtt')
  ws.binaryType='arraybuffer'
  ws.onopen=()=>mqtt(16,join(field('MQTT'),[4,2,0,45],field('ls-'+id)))
  ws.onmessage=e=>parse(e.data)
  ws.onclose=ws.onerror=lost
  let age=0
  clock=setInterval(()=>{
   age++
   if(!subscribed&&age>12)return lost()
   if(age%20===0)mqtt(192,[])
   if(host)for(const c of links.values())if(Date.now()-c.heard>14000)c.close()
  },1000)
 }
 start().catch(lost)
 function leave(){
  if(ended)return
  if(links.size)send(host?'0000000000000000':id,'bye')
  writing.finally(close)
 }
 return {close:leave,frame:buf=>{if(host&&links.size)return send('0000000000000000',buf)}}
}
