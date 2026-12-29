'use strict'
const CAP=8,SIZE=3180,FOOD=2436,TAU=Math.PI*2,base=i=>4+i*304
const colors=['#dcff57','#ff638b','#55f5d5','#c198ff','#ffae53','#77baff','#ff81de','#84ed80']
const trig=Int32Array.from({length:1024},(_,i)=>Math.round(10000*Math.cos(i*TAU/1024)))
const turn=(x,y)=>(Math.round(Math.atan2(y,x)*1024/TAU)+1024)%1024
const bridge=globalThis.webkit?.messageHandlers?.loveSnake
const native=!!bridge
const decodeFrame=s=>{
 const raw=atob(s),b=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)b[i]=raw.charCodeAt(i)
 if(b.byteLength!==SIZE*4)throw Error('Wrong native frame size')
 return new Int32Array(b.buffer)
}
async function makeArena(seed){
 if(native){
  const run=async msg=>decodeFrame(await bridge.postMessage(msg))
  return {state:await run({op:'start',seed}),async seat(i,role){this.state=await run({op:'seat',index:i,role})},
   async step(wishes){this.state=await run({op:'step',wishes})}}
 }
 const answer=await fetch('snake.wasm')
 if(!answer.ok)throw Error('Could not load Love engine.')
 const {instance}=await WebAssembly.instantiate(await answer.arrayBuffer(),{})
 const a=instance.exports;a.__wasm_call_ctors?.()
 const ptr=a.blood_alloc(SIZE*4,16),table=a.blood_alloc(4096,16)
 new Int32Array(a.memory.buffer,table,1024).set(trig)
 if(!a.snake_start(ptr,SIZE,seed))throw Error('Engine startup failed')
 return {state:new Int32Array(a.memory.buffer,ptr,SIZE),
  async seat(i,role){if(!a.snake_seat(ptr,SIZE,i,role))throw Error('Seat rejected')},
  async step(wishes){
   for(let i=0;i<CAP;i++){let h=base(i);this.state[h+6]=wishes[2*i];this.state[h+7]=wishes[2*i+1]}
   if(!a.snake_step(ptr,SIZE,table,1024))throw Error('Engine rejected input')
  }}
}
// A snapshot is self-contained. One delayed packet cannot corrupt later frames.
function packet(s){
 const words=new Uint16Array(SIZE)
 let p=0
 words[p++]=s[0]
 for(let i=0;i<CAP;i++){
  const h=base(i);words[p++]=s[h]
  if(!s[h])continue
  const n=16+2*s[h+2]
  words.set(s.subarray(h+1,h+n),p);p+=n-1
 }
 words.set(s.subarray(FOOD),p)
 return words.buffer.slice(0,(p+SIZE-FOOD)*2)
}
function unpack(buf){
 if(!(buf instanceof ArrayBuffer)||buf.byteLength>SIZE*2||buf.byteLength%2)return null
 const w=new Uint16Array(buf),s=new Int32Array(SIZE)
 let p=0;s[0]=w[p++]
 for(let i=0;i<CAP;i++){
  const h=base(i),role=w[p++]
  if(role===0)continue
  if(role!==1&&role!==2)return null
  const len=w[p+1]
  if(!len||len>144)return null
  const n=15+len*2
  if(p+n>w.length)return null
  s[h]=role;s.set(w.subarray(p,p+n),h+1);p+=n
  if(s[h+5]>=1024||s[h+9]>24000||s[h+10]>16000||s[h+15]>=CAP)return null
 }
 if(w.length-p!==SIZE-FOOD)return null
 s.set(w.subarray(p),FOOD);return s
}
function bot(s,id){
 const h=base(id),dir=s[h+5],x=s[h+9],y=s[h+10]
 const vx=trig[dir]/10000,vy=trig[(dir+768)%1024]/10000
 let dx=12000-x,dy=8000-y,weight=1e10
 for(let k=FOOD;k<s.length;k+=3){
  const u=s[k]-x,v=s[k+1]-y,dist=u*u+v*v
  if(dist<120*120||u*vx+v*vy< -160)continue
  const z=dist/(s[k+2]**.5)
  if(z<weight){weight=z;dx=u;dy=v}
 }
 if(x<920||y<920||x>23080||y>15080)return turn(12000-x,8000-y)
 let u=0,v=0
 for(let j=0;j<CAP;j++){
  const b=base(j)
  if(j===id||!s[b]||s[b+1]||s[b+13])continue
  for(let k=0;k<s[b+2];k+=4){
   const ax=s[b+16+2*k]-x,ay=s[b+17+2*k]-y
   if(Math.abs(ax)>1190||Math.abs(ay)>1190||ax*vx+ay*vy<0)continue
   const dist=ax*ax+ay*ay+1
   if(dist<980000){u-=ax/dist;v-=ay/dist}
  }
 }
 if(u||v)return turn(u,v)
 return (turn(dx,dy)+Math.round(12*Math.sin((s[0]+id*47)/24))+1024)%1024
}
if(typeof module!=='undefined')module.exports={base,trig,packet,unpack,bot,makeArena}
