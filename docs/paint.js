const arena=document.getElementById('arena'),ctx=arena.getContext('2d',{alpha:false})
const mini=document.getElementById('mini'),mc=mini.getContext('2d')
let W=0,H=0,D=1,cam=null,paper,screenZoom=1
const mix=(a,b,t)=>a+(b-a)*t
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()}
function line(c,p,w,col){c.lineWidth=w;c.strokeStyle=col;c.stroke(p)}
function mottled(w,h,step){
 const sky=document.createElement('canvas');sky.width=w;sky.height=h
 const c=sky.getContext('2d'),g=c.createRadialGradient(w*.51,h*.44,8,w*.51,h*.44,Math.hypot(w,h)*.56)
 g.addColorStop(0,'#22264b');g.addColorStop(.6,'#171a39');g.addColorStop(1,'#0c0e22')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 const p=new Path2D()
 for(let i=0;i<w;i+=step){p.moveTo(i,0);p.lineTo(i,h)}
 for(let j=0;j<h;j+=step){p.moveTo(0,j);p.lineTo(w,j)}
 line(c,p,1,'#9091de15')
 for(let i=0;i<w;i+=step)for(let j=0;j<h;j+=step)circle(c,i,j,1.15,'#a6adff32')
 return sky
}
function resize(){
 W=arena.clientWidth;H=arena.clientHeight;D=Math.min(2,devicePixelRatio||1)
 arena.width=W*D;arena.height=H*D
 ctx.setTransform(D,0,0,D,0,0);paper=mottled(W,H,48)
}
resize();window.addEventListener('resize',resize)
const board=mottled(2400,1600,48)
function sparkle(c,x,y,r,color){
 c.save();c.translate(x,y);c.scale(r,r)
 c.fillStyle=color;c.beginPath();c.moveTo(0,-1.35)
 for(let i=0;i<4;i++){c.quadraticCurveTo(.13,-.14,1,0);c.rotate(Math.PI/2)}
 c.fill();c.restore()
}
const pellets=colors.map(col=>{
 const sprite=document.createElement('canvas');sprite.width=sprite.height=76
 const c=sprite.getContext('2d'),g=c.createRadialGradient(38,38,3,38,38,37)
 g.addColorStop(0,col+'73');g.addColorStop(.42,col+'22');g.addColorStop(1,col+'00')
 circle(c,38,38,37,g);circle(c,38,38,10,col);circle(c,35,34,3,'#ffffffbb');return sprite
})
function snake(c,pts,r,color,angle,time,dash,protectedNow,hero){
 const [x,y]=pts[0],p=new Path2D()
 p.moveTo(x,y)
 for(let k=1;k<pts.length;k++)p.lineTo(pts[k][0],pts[k][1])
 c.lineJoin='round';c.lineCap='round'
 c.save()
 if(dash||hero){c.shadowBlur=hero?12:18;c.shadowColor=color+(hero?'6a':'99')}
 line(c,p,r*2.35,'#0b0a22')
 c.shadowBlur=0
 line(c,p,r*2,color)
 line(c,p,r*2,'#13133d40')
 c.translate(0,-r*.17);line(c,p,r*1.7,color)
 c.translate(0,r*.17)
 let dist=0
 for(let k=1;k<pts.length;k++){
  const [u,v]=pts[k],[a,b]=pts[k-1]
  dist+=Math.hypot(u-a,v-b)
  if(dist<r*1.52)continue
  dist=0
  const z=Math.atan2(v-b,u-a)
  c.save();c.translate(u,v);c.rotate(z)
  c.beginPath();c.moveTo(-r*.15,-r*.46);c.lineTo(r*.16,0);c.lineTo(-r*.15,r*.46)
  c.lineWidth=r*.28;c.strokeStyle='#15143126';c.stroke();c.restore()
 }
 if(protectedNow){c.setLineDash([5,9]);line(c,p,r*2.22,'#f7f6ff93');c.setLineDash([])}
 c.translate(x,y);c.rotate(angle)
 if(Math.sin(time*.004)>-.2){
  const tongue=new Path2D('M 1 0 L 1.94 0 L 2.25 -.21 M 1.94 0 L 2.25 .21')
  c.save();c.scale(r,r);line(c,tongue,.14,'#ff638b');c.restore()
 }
 const face=(size,fill)=>{c.beginPath();c.ellipse(0,0,r*1.3*size,r*1.16*size,0,0,TAU);c.fillStyle=fill;c.fill()}
 face(1.09,'#101128');face(1,color)
 for(let i of [-1,1]){
  circle(c,r*.33,r*.625*i,r*.584,'#101128')
  circle(c,r*.33,r*.625*i,r*.495,'#fff')
  circle(c,r*.49,r*.58*i,r*.285,'#101128')
  circle(c,r*.585,r*.58*i-r*.09,r*.084,'#fff')
  circle(c,-r*.37,r*.79*i,r*.157,'#f8878fab')
 }
 c.restore()
}
const decorations=[
 [2,[-.12,.13,.03,.31,.09,-.04,.185,.15,.25,.27,.06,.26,.13,.38,.17,.46,.21,.40,.245,.36]],
 [1,[1.1,.28,.92,.45,.99,.04,.89,.1,.78,.17,.955,.31,.86,.34,.82,.36,.79,.31,.765,.26]],
 [4,[-.05,.89,.04,.67,.095,1.02,.18,.90,.26,.77,.035,.76,.122,.64,.165,.57,.235,.69,.265,.71]],
 [3,[1.07,.92,.885,.83,.99,.56,.882,.58,.756,.58,.96,.81,.83,.86,.77,.88,.78,.75,.712,.72]]
]
function ribbon(a,t,index){
 const out=[],small=W<800||H>W
 for(let j=0;j<3;j++){
  const k=j*6
  for(let i=0;i<=55;i++){
   const u=i/55,v=1-u,b=v*v*v,d=3*v*v*u,e=3*u*u*v,f=u*u*u
   let x=(a[k]*b+a[k+2]*d+a[k+4]*e+a[k+6]*f)*W
   let y=(a[k+1]*b+a[k+3]*d+a[k+5]*e+a[k+7]*f)*H
   if(small){
    x=(x-W/2)*.88+W/2
    const band=Math.min(H*.215,Math.max(75,(H-440)*.43))
    y=index<2 ? (y/H-.01)*band*1.95 : H+(y/H-1.02)*band*1.8
   }
   const q=t*.00073+i*.036+j*1.98+index*1.7
   x+=Math.cos(q)*Math.min(16,W*.015);y+=Math.sin(q*1.35)*Math.min(15,H*.012)
   out.push([x,y])
  }
 }
 return out.reverse()
}
function lobbyPaint(t){
 ctx.drawImage(paper,0,0)
 let seed=246813
 const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<135;i++){
  let x=roll()*W,y=roll()*H,b=roll(),d=Math.abs(x-W*.5)
  if(d<W*.235&&y>H*.1&&y<H*.86)continue
  const r=1+Math.sin(t*.002+i)*.14
  if(i%6===0)sparkle(ctx,x,y,(4+b*7)*r,colors[i%7])
  else if(i%4===0){let k=(17+b*30)*r;ctx.drawImage(pellets[i%8],x-k/2,y-k/2,k,k)}
  else circle(ctx,x,y,r*(.65+b*1.7),'#a6bbff70')
 }
 decorations.forEach(([col,curve],i)=>{
  const pts=ribbon(curve,t,i),a=pts[0],b=pts[4]
  const radius=Math.min(W<800?W*.035:W*.023,H*.037,34)
  snake(ctx,pts,radius,colors[col],Math.atan2(a[1]-b[1],a[0]-b[0]),t+1500*i,false,false,true)
 })
}
function render(s,prev,blend,id,roster,t){
 const h=base(id),x=s[h+9]/10,y=s[h+10]/10
 const scale=Math.max(.44,Math.min(1.52,Math.max(W/1610,H/1080)))
 if(!cam||cam.life!==s[h+12])cam={x,y,life:s[h+12]}
 const k=Math.min(1,((t-cam.last)||17)/84);cam.last=t
 cam.x=mix(cam.x,x,k);cam.y=mix(cam.y,y,k)
 screenZoom=scale
 ctx.fillStyle='#0a0c1c';ctx.fillRect(0,0,W,H)
 ctx.save();ctx.translate(W/2,H/2);ctx.scale(scale,scale);ctx.translate(-cam.x,-cam.y)
 ctx.drawImage(board,0,0)
 ctx.lineWidth=5;ctx.strokeStyle='#8077ba';ctx.strokeRect(0,0,2400,1600)
 ctx.setLineDash([12,26]);ctx.lineWidth=2;ctx.strokeStyle='#b3aeeb88';ctx.strokeRect(8,8,2384,1584);ctx.setLineDash([])
 const dx=W/scale/2+45,dy=H/scale/2+45
 for(let j=FOOD;j<SIZE;j+=3){
  const px=s[j]/10,py=s[j+1]/10
  if(Math.abs(px-cam.x)>dx||Math.abs(py-cam.y)>dy)continue
  const col=(j*13)%8,r=(s[j+2]===1?17:30)*(1+.1*Math.sin(j+t*.003))
  ctx.drawImage(pellets[col],px-r,py-r,r*2,r*2)
  if(s[j+2]>1)sparkle(ctx,px,py,r*.32,'#fffbe3')
 }
 for(let j=1;j<=CAP;j++){
  const i=(j+id)%CAP,b=base(i),identity=roster[i]
  if(!s[b]||!identity)continue
  const col=colors[identity.color],len=s[b+2]
  if(s[b+1]){
   let age=72-s[b+1]
   if(age<24)for(let q=0;q<24;q++){const a=q*TAU/24,d=age*(1+q%4);circle(ctx,s[b+9]/10+Math.cos(a)*d,s[b+10]/10+Math.sin(a)*d,4-age/6,col)}
   continue
  }
  const pts=[],prior=prev&&prev[b]&&prev[b+12]===s[b+12]&&!prev[b+1]
  for(let m=0;m<len;m++){
   const pos=b+16+m*2
   const tween=prior&&m<prev[b+2]
   pts.push([(tween?mix(prev[pos],s[pos],blend):s[pos])/10,(tween?mix(prev[pos+1],s[pos+1],blend):s[pos+1])/10])
  }
  const [u,v]=pts[0]
  const r=11+Math.min(2.4,s[b+3]/42)
  snake(ctx,pts,r,col,s[b+5]*TAU/1024,t,s[b+14],s[b+13]>0,false)
  ctx.save()
  ctx.font='700 15px Space,system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#101128'
  const name=i===id?'You':identity.name
  ctx.strokeText(name,u,v-27);ctx.fillStyle=i===id?col:'#fffbf4';ctx.fillText(name,u,v-27)
  ctx.restore()
 }
 ctx.restore()
}
function radar(s,id,roster){
 mc.clearRect(0,0,288,192)
 mc.strokeStyle='#adb5f058';mc.lineWidth=2
 const w=Math.min(288,W/screenZoom*.12),h=Math.min(192,H/screenZoom*.12)
 mc.strokeRect(cam.x*.12-w/2,cam.y*.12-h/2,w,h)
 for(let i=0;i<CAP;i++){
  const b=base(i)
  if(!s[b]||s[b+1])continue
  if(i===id)circle(mc,s[b+9]*.012,s[b+10]*.012,11,'#fff')
  circle(mc,s[b+9]*.012,s[b+10]*.012,i===id?8:5,colors[roster[i]?.color??i])
 }
}
