(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const gasEl=document.getElementById('gas'),statusEl=document.getElementById('status');
const startScreen=document.getElementById('start-screen'),complete=document.getElementById('complete');
let W=960,H=540,dpr=1,running=false,done=false,last=0,gas=100,grapple=0,slashFlash=0;
const world={w:1500,h:1100};
const player={x:220,y:720,vx:0,vy:0,z:0,vz:0,dirX:1,dirY:0};
const cam={x:0,y:0};
const buildings=[
{x:120,y:570,w:180,h:130,h:130},{x:410,y:480,w:170,d:120,h:190},
{x:720,y:590,w:190,d:130,h:150},{x:1020,y:410,w:210,d:140,h:220},
{x:1180,y:760,w:170,d:130,h:170},{x:480,y:850,w:190,d:130,h:120},
{x:850,y:180,w:170,d:130,h:180},{x:130,y:220,w:160,d:120,h:145}
].map(b=>({...b,d:b.d||120}));
const target={x:1320,y:320};
const input={x:0,y:0,jump:false,boost:false,attack:false};
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,1.5);W=Math.max(1,r.width);H=Math.max(1,r.height);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);cam.x=(player.x-player.y)*.62;cam.y=(player.x+player.y)*.32-H*.08-player.z}
addEventListener('resize',resize);resize();
function iso(x,y,z=0){return {x:(x-y)*.62+W*.5-cam.x,y:(x+y)*.32+H*.42-cam.y-z}}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
function drawGround(){ctx.fillStyle='#17242b';ctx.fillRect(0,0,W,H);
 // isometric paving grid
 for(let y=-500;y<1800;y+=80)for(let x=-500;x<2100;x+=80){let p=iso(x,y);ctx.strokeStyle=((x+y)/80)%2?'#273740':'#202f37';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x,p.y);let a=iso(x+80,y),b=iso(x+80,y+80),c=iso(x,y+80);ctx.lineTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.stroke()}
 // wall in far distance
 let a=iso(-100,50),b=iso(1600,50);ctx.strokeStyle='#56616a';ctx.lineWidth=22;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.strokeStyle='#8b9699';ctx.lineWidth=2;ctx.stroke()
}
function drawBuilding(b){const p=iso(b.x,b.y),q=iso(b.x+b.w,b.y),r=iso(b.x+b.w,b.y+b.d),s=iso(b.x,b.y+b.d);const top=[p,q,r,s],z=b.h;
 poly([s,r,{x:r.x,y:r.y-z},{x:s.x,y:s.y-z}],'#263b43','#51636a');
 poly([q,r,{x:r.x,y:r.y-z},{x:q.x,y:q.y-z}],'#1a2b33','#43545c');
 poly(top.map(v=>({x:v.x,y:v.y-z})),'#53636a','#93a0a0');
 // roof tiles / windows
 const center=iso(b.x+b.w/2,b.y+b.d/2,z+3);
 ctx.fillStyle='#26343a';ctx.fillRect(center.x-13,center.y-8,26,16);
 ctx.fillStyle='#d0b17a';ctx.fillRect(center.x-4,center.y-5,5,6);
}
function drawTower(){const p=iso(target.x,target.y);ctx.fillStyle='#d6b77c';ctx.fillRect(p.x-7,p.y-55,14,55);ctx.fillStyle='#e6d1a0';ctx.fillRect(p.x-13,p.y-62,26,9);ctx.fillStyle='#e3c887';ctx.beginPath();ctx.arc(p.x,p.y-68,5,0,Math.PI*2);ctx.fill()}
function drawPlayer(){const p=iso(player.x,player.y,player.z); // shadow
ctx.fillStyle='#080d11aa';ctx.beginPath();ctx.ellipse(p.x,p.y+4,9,4,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#202b34';ctx.fillRect(p.x-6,p.y-22,12,19);ctx.fillStyle='#c7bca5';ctx.fillRect(p.x-5,p.y-31,10,9);ctx.fillStyle='#9b5547';ctx.fillRect(p.x-7,p.y-19,14,5);ctx.fillStyle='#d8e0df';ctx.fillRect(p.x-8,p.y-8,5,9);ctx.fillRect(p.x+3,p.y-8,5,9);
if(grapple>0){const near=nearestBuilding();if(near){const a=iso(player.x,player.y,player.z),b=iso(near.x+near.w/2,near.y+near.d/2,near.h);ctx.strokeStyle='#c9d6d4';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(a.x,a.y-20);ctx.lineTo(b.x,b.y);ctx.stroke()}}
if(slashFlash>0){ctx.strokeStyle='#f0d7a0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y-18,25,-1.2,.9);ctx.stroke()}
}
function nearestBuilding(){let best=null,bd=1e9;for(const b of buildings){let x=b.x+b.w/2,y=b.y+b.d/2,dist=Math.hypot(x-player.x,y-player.y);if(dist<bd){bd=dist;best=b}}return bd<460?best:null}
function draw(){drawGround();buildings.slice().sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(drawBuilding);drawTower();drawPlayer();const vign=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.15,W/2,H/2,Math.max(W,H)*.7);vign.addColorStop(0,'#0000');vign.addColorStop(1,'#03070caa');ctx.fillStyle=vign;ctx.fillRect(0,0,W,H)}
function update(dt){if(!running)return;const speed=input.boost?260:145;let ax=input.x,ay=input.y;const len=Math.hypot(ax,ay);if(len>1){ax/=len;ay/=len}if(Math.abs(ax)+Math.abs(ay)>.05){player.dirX=ax;player.dirY=ay}
player.vx+=(ax*speed-player.vx)*Math.min(1,dt*5);player.vy+=(ay*speed-player.vy)*Math.min(1,dt*5);
if(input.jump&&player.z<2)player.vz=210;
if(input.boost&&gas>0){gas=Math.max(0,gas-dt*17);const b=nearestBuilding();if(b){grapple=1;const tx=b.x+b.w/2,ty=b.y+b.d/2;player.vx+=(tx-player.x)*dt*1.8;player.vy+=(ty-player.y)*dt*1.8;player.vz=Math.max(player.vz,70)}}
else{grapple=Math.max(0,grapple-dt*2);gas=Math.min(100,gas+dt*5)}
player.x=Math.max(40,Math.min(world.w-40,player.x+player.vx*dt));player.y=Math.max(40,Math.min(world.h-40,player.y+player.vy*dt));player.z+=player.vz*dt;player.vz-=430*dt;if(player.z<0){player.z=0;player.vz=0}
if(input.attack){slashFlash=.18;input.attack=false}slashFlash=Math.max(0,slashFlash-dt);
const targetCamX=(player.x-player.y)*.62;const targetCamY=(player.x+player.y)*.32-H*.08-player.z;cam.x+=(targetCamX-cam.x)*Math.min(1,dt*8);cam.y+=(targetCamY-cam.y)*Math.min(1,dt*8);
if(Math.hypot(player.x-target.x,player.y-target.y)<85){done=true;running=false;complete.classList.remove('hidden')}
gasEl.textContent='GAS '+ '▰'.repeat(Math.ceil(gas/12.5))+'▱'.repeat(8-Math.ceil(gas/12.5));statusEl.textContent=grapple>0?'ODM: GRAPPLING':'ODM: READY';
}
function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
document.getElementById('start').onclick=()=>{startScreen.classList.add('hidden');running=true;last=performance.now()};
document.getElementById('again').onclick=()=>{player.x=220;player.y=720;player.z=0;player.vx=player.vy=player.vz=0;gas=100;done=false;complete.classList.add('hidden');running=true};
const stick=document.getElementById('stick'),knob=document.getElementById('knob');let pointer=null;
function setStick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,m=Math.hypot(dx,dy),max=r.width*.34;if(m>max){dx=dx/m*max;dy=dy/m*max}input.x=dx/max;input.y=dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`}
stick.addEventListener('pointerdown',e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);setStick(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===pointer)setStick(e)});function resetStick(){pointer=null;input.x=input.y=0;knob.style.transform='translate(0,0)'}stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);
function hold(id,key){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();input[key]=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>input[key]=false))}
hold('boost','boost');hold('jump','jump');document.getElementById('attack').addEventListener('pointerdown',()=>input.attack=true);
addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='a')input.x=-1;if(e.key==='ArrowRight'||e.key==='d')input.x=1;if(e.key==='ArrowUp'||e.key==='w')input.y=-1;if(e.key==='ArrowDown'||e.key==='s')input.y=1;if(e.key===' ')input.jump=true;if(e.key==='Shift')input.boost=true;if(e.key==='j')input.attack=true});
addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight','a','d'].includes(e.key))input.x=0;if(['ArrowUp','ArrowDown','w','s'].includes(e.key))input.y=0;if(e.key===' ')input.jump=false;if(e.key==='Shift')input.boost=false});
})();
