const assert=require('node:assert/strict')
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const {spawnSync}=require('node:child_process')
const {base,trig,packet,unpack,bot,makeArena}=require('../docs/engine.js')
const py=String.raw`import ctypes as c,sys,hashlib,json
lib=c.CDLL(sys.argv[1])
cases=json.load(sys.stdin)
a=(c.c_int32*3180)()
tbl=(c.c_int32*1024)(*cases["trig"])
assert lib.snake_start(a,3180,777)==1
for seat,wishes in cases["frames"]:
    if seat: assert lib.snake_seat(a,3180,*seat)==1
    for i in range(8):
        a[10+304*i]=wishes[2*i]
        a[11+304*i]=wishes[2*i+1]
    assert lib.snake_step(a,3180,tbl,1024)==1
    print(hashlib.sha256(bytes(a)).hexdigest())`
;(async()=>{
 const wasm=fs.readFileSync('docs/snake.wasm')
 global.fetch=async()=>({ok:true,arrayBuffer:async()=>wasm})
 const arena=await makeArena(777)
 const frames=[],checks=[]
 let hits=0
 const seats=new Map([[30,[1,1]],[40,[6,1]],[70,[7,1]],[200,[1,2]],[470,[7,0]],[690,[7,2]]])
 for(let tick=0;tick<3600;tick++){
  const seat=seats.get(tick)||null
  if(seat)await arena.seat(...seat)
  const s=arena.state
  const wishes=[]
  for(let i=0;i<8;i++)wishes.push(s[base(i)]?bot(s,i):0,Number((tick+i*3)%83<10))
  frames.push([seat,wishes])
  await arena.step(wishes)
  const f=unpack(packet(s))
  assert.equal(f[0],s[0])
  for(let i=0;i<8;i++){
   const j=base(i)
   if(s[j]&&s[j+1]===72)hits++
   const end=j+(s[j]?16+2*s[j+2]:1)
   assert.deepEqual(f.subarray(j,end),s.subarray(j,end))
  }
  assert.deepEqual(f.subarray(2436),s.subarray(2436))
  checks.push(createHash('sha256').update(s).digest('hex'))
 }
 assert.equal(unpack(new ArrayBuffer(18)),null)
 assert.ok(hits>0)
 const native=spawnSync('python3',['-c',py,process.argv[2]||'build/snake.dylib'],{input:JSON.stringify({trig:[...trig],frames}),encoding:'utf8'})
 assert.equal(native.status,0,native.stderr)
 const rows=native.stdout.trim().split('\n')
 assert.equal(rows.length,frames.length)
 for(let t=0;t<checks.length;t++)assert.equal(rows[t],checks[t],'at tick '+t)
 console.log('PASS '+rows.length+' complete native/Wasm frames, '+hits+' bursts, packet round trips, seat changes')
})()
