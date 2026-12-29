const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:51983/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.message))
  await p.goto(url)
  await p.click('#create')
  await p.waitForFunction(()=>mode==='host')
  const testRoom=await p.evaluate(()=>prefix+code)
  const peers=await b.newPage()
  await peers.goto(url)
  // Each connection has its own Peer ID, signaling session, data channel and inputs.
  await peers.evaluate(({id,relay})=>{
   window.testClients=[]
   window.join=async i=>new Promise((resolve,reject)=>{
    const client=new Peer()
    if(relay)client.options.config.iceTransportPolicy='relay'
    testClients.push(client)
    const timeout=setTimeout(()=>reject('no answer '+i),21000)
    client.on('error',e=>reject(e.message))
    client.on('open',()=>{
     const c=client.connect(id,{reliable:true,serialization:'raw'})
     c.on('open',()=>c.send(JSON.stringify({t:'hello',name:'Tester '+i,color:0})))
     c.on('data',v=>{
      if(v instanceof ArrayBuffer){
       const s=unpack(v)
       if(s&&client.seat&&s[base(client.seat)]===1){
        c.send(JSON.stringify({t:'turn',a:i*100,boost:false}))
        client.tick=s[0];clearTimeout(timeout);resolve(client.seat)
       }
      }else{
       const msg=JSON.parse(v)
       if(msg.t==='seats')client.seat=msg.you
       if(msg.t==='full'){clearTimeout(timeout);resolve('full')}
      }
     })
    })
   })
  },{id:testRoom,relay:!!process.env.RELAY})
  if(process.env.RELAY){
   assert.equal(await peers.evaluate(()=>join(1)),1)
   await p.waitForFunction(()=>peers.get(1)?.a===100)
   const result=await p.evaluate(async()=>{
    const stats=await peers.get(1).link.peerConnection.getStats()
    const pair=[...stats.values()].find(x=>x.type==='candidate-pair'&&x.nominated&&x.state==='succeeded')
    return [stats.get(pair.localCandidateId).candidateType,stats.get(pair.remoteCandidateId).candidateType]
   })
   console.log('ICE',result)
   assert.ok(result.includes('relay'))
   console.log('PASS relay route')
   return
  }
  const seats=await peers.evaluate(()=>Promise.all([1,2,3,4,5,6,7].map(join)))
  assert.deepEqual(seats.slice().sort(),[1,2,3,4,5,6,7])
  await p.waitForFunction(()=>peers.size===7&&[...peers.values()].every(d=>d.a>0))
  assert.equal(await p.evaluate(()=>new Set(roster.map(r=>r.color)).size),8)
  assert.equal(await peers.evaluate(()=>join(8)),'full')
  await peers.evaluate(()=>testClients[2].destroy())
  await p.waitForFunction(()=>peers.size===6&&roster.filter(r=>r?.human).length===7)
  assert.equal(await peers.evaluate(()=>join(9)),seats[2])
  console.log('PASS 8 players, 7 independent streams, distinct skins, wait at capacity, replace a departed player')
 }finally{await b.close()}
})()
