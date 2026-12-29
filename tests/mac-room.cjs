const {spawn}=require('node:child_process')
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const app=process.argv[2]||'build/Love Snake.app/Contents/MacOS/LoveSnake'
const url=process.env.GAME_URL||'https://love-snake.akeyo.io/'
let active
async function launch(...argv){
 const p=active=spawn(app,argv)
 p.stderr.on('data',b=>process.stderr.write(b))
 let resolve,reject
 const room=new Promise((r,j)=>{resolve=r;reject=j})
 p.stdout.on('data',b=>{
  const code=b.toString().match(/ROOM ([A-Z2-9]{8})/)
  if(code)resolve(code[1])
  else process.stdout.write(b)
 })
 const done=once(p,'exit').then(([exit])=>{if(argv[0]==='--host-test')reject(Error('No native room, exit '+exit));return exit})
 return {room,done}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const p=await b.newPage()
  p.setDefaultTimeout(26000)
  p.on('pageerror',e=>console.log('JS',e.message))
  await p.goto(url)
  await p.fill('#nickname','BrowserSnake')
  await p.click('#create')
  await p.waitForFunction(()=>mode==='host'&&stepCount>15)
  const guest=await launch('--test-room',await p.evaluate(()=>code))
  await Promise.race([p.waitForFunction(()=>peers.get(1)?.a===768&&roster[1].name==='MacSnake'),guest.done.then(()=>{throw Error('No Mac input')})])
  assert.equal(await guest.done,0)
  console.log('PASS Mac guest steers on browser host')
  await p.click('#leave');await p.click('#confirm')
  const host=await launch('--host-test')
  const code=await host.room
  await p.goto(url+'#room='+code)
  await p.waitForSelector('#code')
  await p.click('#create')
  await p.waitForFunction(()=>mode==='guest'&&roster[0].name==='MacSnake')
  await p.keyboard.down('ArrowDown')
  await p.waitForFunction(()=>snap[base(self)+6]===256)
  assert.equal(await host.done,0)
  console.log('PASS browser guest steers on Mac host')
 }finally{
  if(active&&active.exitCode===null)active.kill()
  await b.close()
 }
})()
