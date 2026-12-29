// One end per network. Pass ROOM on the guest, use --dispatch on the host
// to request a temporary GitHub-hosted Linux client for a test-only match.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const {execFileSync}=require('node:child_process')
const url=process.env.GAME_URL||'https://love-snake.akeyo.io/'
const room=(process.env.ROOM||'').replace('-','').toUpperCase()
if(room&&!/^[A-HJ-NP-Z2-9]{8}$/.test(room))throw Error('Invalid room')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const p=await b.newPage()
  p.setDefaultTimeout(27000)
  await p.goto(url+(room?'#room='+room:''))
  await p.fill('#nickname',room?'GuestCheck':'HostCheck')
  await p.click('#create')
  if(room){
   await p.waitForFunction(()=>mode==='guest'&&roster[0].human)
   await p.keyboard.down('ArrowDown')
   await p.waitForFunction(()=>snap[base(self)+6]===256)
   const t=await p.evaluate(()=>snap[0])
   await p.keyboard.up('ArrowDown')
   await p.keyboard.down('ArrowLeft')
   await p.waitForFunction(t=>snap[base(self)+6]===512&&(snap[0]+60000-t)%60000>=40,t)
   console.log('Transport',await p.evaluate(()=>usingRelay?'relay':'direct'))
   console.log('PASS received authoritative state and two changes in direction from a remote host')
   await p.waitForTimeout(1400)
  }else{
   await p.waitForFunction(()=>mode==='host'&&stepCount>5)
   const id=await p.evaluate(()=>code)
   if(process.argv.includes('--dispatch')){
    execFileSync('gh',['workflow','run','network.yml','-f','code='+id],{stdio:'inherit'})
   }else console.log('Test room',id)
   console.log('Test host ready')
   await p.waitForFunction(()=>[...peers.values()].some(x=>x.a===512),null,{timeout:160000})
   console.log('PASS host received remote input')
   await p.waitForTimeout(3500)
  }
 }catch(e){
  const page=b.contexts()[0]?.pages()[0]
  if(page)console.log('Game message',await page.locator('#status').textContent().catch(()=>'Unavailable'))
  throw e
 }finally{await b.close()}
})()
