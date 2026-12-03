// Shared battlefield presentation. The combat engine owns damage and turn resolution.
function createBattleStage(canvas,frames){
 const g=canvas.getContext('2d'),W=800,H=500,homes=[{x:220,y:421,k:.62},{x:591,y:252,k:.54}],motions=[null,null],hitAt=[-Infinity,-Infinity];
 let enabled=false,monster=null,raf=0,bossSide=-1,bossDeath=null;const dead=new Set(),rescues=[],cauldrons=[],damageNumbers=[];
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
 const actorProfile=i=>{try{return frames[i].contentWindow.eval("equipped.sword ? weapon().profile : 'slash'")}catch{return 'slash'}};
 function move(i,now){
  const m=motions[i],h=homes[i],o=homes[1-i];let q=0,t=null;
  if(m){t=clamp(now-m.start,0,m.duration);if(m.melee&&!(i===1&&monster==='abyssBoss')){const arrive=m.contacts[0]-100,leave=m.apply+90;q=t<m.windup?0:t<arrive?smooth((t-m.windup)/Math.max(1,arrive-m.windup)):t<leave?1:1-smooth((t-leave)/Math.max(1,m.duration-leave))}if(t>=m.duration){motions[i]=null;t=null;q=0}}
  const dx=o.x-h.x,dy=o.y-h.y,dist=Math.hypot(dx,dy),gap=i===1&&monster?92:100,travel=Math.max(0,dist-gap)*(m?.clash?.5:1);
  let x=h.x+dx/dist*travel*q,y=h.y+dy/dist*travel*q;
  const hit=clamp(1-(now-hitAt[i])/250);x+=(i?1:-1)*Math.sin(hit*Math.PI*5)*hit*9;
  return {x,y,k:mix(h.k,o.k,q),q,t,m,hit};
 }
 function ellipse(x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill()}
 function platform(h){ellipse(h.x,h.y+5,100*h.k/.62,20*h.k/.62,'#514938');const z=g.createLinearGradient(0,h.y-17,0,h.y+19);z.addColorStop(0,'#b4a685');z.addColorStop(1,'#82745a');ellipse(h.x,h.y,100*h.k/.62,20*h.k/.62,z);g.strokeStyle='#6a5b43';g.lineWidth=1.6;g.stroke()}
 function paintActor(i,p,now){
  if(i===1&&monster==='abyssBoss'){g.save();g.translate(590+p.hit*2,270);g.scale(.46,.46);g.translate(-450,-520);AbyssSkeleton.draw(g,now,AbyssSkeleton.pose(p.t,now,true,p.m?.bossKind||'attack',p.m?.bossSide||-1));g.restore();return}
  ellipse(p.x,p.y+2,46*p.k/.62,8*p.k/.62,'#26221965');
  g.save();g.translate(p.x,p.y);g.scale(i===0?p.k:-p.k,p.k);
  if(p.hit>0)g.globalAlpha=.8+.2*Math.cos(p.hit*18);
  if(i===1&&monster){BattleMonsters.draw(g,monster,p.t===null||!p.m?.melee?null:SkillAnimation.pose(p.m,p.t).phase,now)}
  else{const w=frames[i].contentWindow,c=frames[i].contentDocument?.getElementById('rigCanvas');if(c){w.renderBattlePose(p.t===null?null:SkillAnimation.pose(p.m,p.t));g.drawImage(c,-340,-434)}}
  g.restore();
  if(p.m&&p.t!==null&&p.m.kind==='recover'){const n=p.t/p.m.duration;g.save();g.globalAlpha=Math.sin(n*Math.PI)*.8;for(let k=0;k<5;k++){let a=k*Math.PI*2/5;ellipse(p.x+Math.cos(a)*25,p.y-60-45*n+Math.sin(a)*8,3,3,'#8dd2ee')}g.restore()}
 }
 function ring(x,y,rx,ry,color,width=2){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 function path(pts,color,width=2){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.stroke()}
 function burst(x,y,r,color,n=8){for(let k=0;k<n;k++){const a=k*Math.PI*2/n;path([[x+Math.cos(a)*r*.35,y+Math.sin(a)*r*.35],[x+Math.cos(a)*r,y+Math.sin(a)*r]],color,2)}}
 function rune(x,y,r,color,rot=0,n=6){ring(x,y,r,r,color);const pts=Array.from({length:n+1},(_,k)=>[x+Math.cos(rot+k*Math.PI*2/n)*r,y+Math.sin(rot+k*Math.PI*2/n)*r]);path(pts,color,1.5)}
 function effect(i,p,other){
  if(!p.m||p.t===null||i===1&&monster==='abyssBoss')return;const m=p.m,t=p.t,dir=i?-1:1,col=m.color,from={x:p.x,y:p.y-68},to=m.clash?{x:(p.x+other.x)/2,y:(p.y+other.y)/2-65}:{x:other.x,y:other.y-64};
  g.save();
  for(let j=0;j<m.contacts.length;j++){
   const c=m.contacts[j],dt=t-c,alt=j%2?-1:1;
   const flight=m.style==='bow'?160:240;if(m.ranged&&dt>=-flight&&dt<=0){const q=smooth((dt+flight)/flight),x=mix(from.x,to.x,q),y=mix(from.y,to.y,q);g.globalAlpha=.9;
    if(m.style==='bow'){path([[x-dir*25,y+4],[x,y]],col,2.5);path([[x-dir*7,y-4],[x,y],[x-dir*7,y+5]],col,2);if(m.motif==='starRain')burst(x,y,7,col,5)}
    else{ellipse(x,y,m.motif==='burst'?12:7,m.motif==='burst'?12:7,col);ring(x,y,15,11,col,1.5);path([[x-dir*23,y+6],[x,y]],col,3)}
   }
   if(dt>=-85&&dt<=150){const f=clamp((dt+85)/235),a=Math.sin(f*Math.PI);g.globalAlpha=a*.9;g.save();g.translate(to.x,to.y);g.scale(dir,1);
    if(m.melee&&!(i===1&&monster==='slime')){
     if(m.style==='crush'){path([[-22,-63],[0,-3],[25,37]],col,7);path([[-31,30],[-12,22],[0,37],[16,23],[30,32]],col,2.8)}
     else if(m.style==='thrust'||m.style==='dash'){path([[-70,12],[36,-7]],col,m.style==='dash'?4:6);path([[-31,18],[29,5]],'#fff1cb',2)}
     else if(m.style==='sweep'){g.beginPath();g.moveTo(-57,8);g.quadraticCurveTo(0,-28,53,6);g.strokeStyle=col;g.lineWidth=7;g.stroke()}
     else{g.scale(1,alt);g.beginPath();g.moveTo(-41,-43);g.quadraticCurveTo(38,-20,22,39);g.strokeStyle=col;g.lineWidth=5;g.stroke()}
    }
    if(m.motif==='lightning'){path([[-10,-58],[8,-34],[-9,-16],[15,7],[-2,30]],'#d9f2ff',4)}
    if(m.motif==='fracture'||m.motif==='quake'||m.motif==='shatter'||m.motif==='break'||m.motif==='magicBreak'){for(let k=0;k<4;k++)path([[0,25],[(k-1.5)*18,35],[(k-1.5)*28,29]],col,2)}
    if(m.motif==='crescent'||m.motif==='bloodMoon'){g.beginPath();g.arc(0,0,37,-1.4,1.4);g.strokeStyle=col;g.lineWidth=8;g.stroke()}
    if(m.motif==='venom')for(let k=0;k<5;k++)ellipse((k-2)*12,-18+Math.sin(k*2)*15,5,7,col);
    if(m.motif==='curse'){for(let k=0;k<3;k++)path([[-26+k*18,-33],[-19+k*18,-9],[-25+k*18,8]],'#6f488e',4)}
    if(m.motif==='execute'){path([[-22,-23],[22,23]],col,3);path([[-22,23],[22,-23]],'#ffe0c1',3)}
    if(m.motif==='flash'){path([[-65,2],[55,2]],'#fff8db',2);path([[-45,-11],[31,-11]],col,1.5)}
    if(m.motif==='pierce'){ring(0,0,12+f*18,8+f*8,col,2);path([[-45,1],[39,1]],'#fff0c6',2)}
    if(m.motif==='power'||m.motif==='imbue'){for(let k=0;k<3;k++)path([[-17+k*17,-40],[-8+k*17,-12],[-12+k*17,5]],col,3)}
    if(m.motif==='double'||m.motif==='triple'){const z=m.motif==='double'?2:3;for(let k=0;k<z;k++)if(k<=j)ellipse((k-(z-1)/2)*12,40,3,3,col)}
    if(m.motif==='starRain'){for(let k=0;k<3;k++){const x=(k-1)*17,y=-17-k*6;burst(x,y,7,col,4)}}
    if(m.motif==='soul'||m.motif==='burst'||m.motif==='spirit'||m.motif==='rage')ring(0,0,20+f*28,13+f*21,col,3);
    burst(0,0,12+f*22,col,m.motif==='starRain'?5:7);g.restore();
   }
   if(!m.clash&&dt>=0&&m.lastHit<j){m.lastHit=j;hitAt[1-i]=performance.now()}
  }
  const pulse=m.offensive&&m.heal?Math.sin(Math.PI*clamp((t-m.apply)/(m.duration-m.apply))):Math.sin(Math.PI*clamp(t/m.duration));
  if(m.heal||m.up||m.clean||m.self||m.shield){g.globalAlpha=pulse*.76;const x=from.x,y=from.y;
   if(m.heal){for(let k=0;k<5;k++){let xx=x+Math.sin(k*2.3)*24,yy=y+30-65*clamp(t/m.duration)-k*5;path([[xx-4,yy],[xx+4,yy]],'#a6e2ad',2);path([[xx,yy-4],[xx,yy+4]],'#a6e2ad',2)}ring(x,p.y,30+12*pulse,8,col)}
   if(m.shield){g.beginPath();g.moveTo(x,y-58);g.quadraticCurveTo(x+43,y-45,x+40,y-5);g.quadraticCurveTo(x+30,y+34,x,y+49);g.quadraticCurveTo(x-30,y+34,x-40,y-5);g.quadraticCurveTo(x-43,y-45,x,y-58);g.closePath();g.fillStyle=col+'22';g.fill();g.strokeStyle=col;g.lineWidth=3;g.stroke();if(m.motif==='mirror')ring(x,y,30,44,col,2);if(m.motif==='bastion'){path([[x-32,y-38],[x-32,y-21],[x-18,y-21],[x-18,y-38],[x-4,y-38],[x-4,y-21],[x+10,y-21],[x+10,y-38],[x+24,y-38],[x+24,y-21],[x+36,y-21]],col,2.5)}if(m.motif==='counter')path([[x-27,y+22],[x+27,y-23],[x+12,y-23],[x+27,y-23],[x+27,y-8]],col,3);if(m.motif==='magicShield')rune(x,y,23,col,t*.001,5);if(m.motif==='lifeShield')ring(x,y+6,28,37,'#ddf6cd',1.5)}
   if(m.up){for(let k=0;k<3;k++){const yy=y+20-k*22-10*pulse;path([[x-12,yy+7],[x,yy-6],[x+12,yy+7]],col,2.5)}}
   if(m.clean){for(let k=0;k<7;k++){let a=k*6.283/7+t*.001;ellipse(x+Math.cos(a)*36,y+Math.sin(a)*45,3,3,col)}}
   if(m.self){g.globalAlpha=pulse*.85;path([[x-20,y-35],[x+13,y-12],[x-9,y+13],[x+22,y+30]],'#df6575',3)}
   if(m.motif==='sun'||m.motif==='holySeal'||m.motif==='halo'||m.motif==='sanctuary'||m.motif==='hymn'||m.motif==='salvation'){rune(x,y-44,19,col,t*.0008,m.motif==='sun'?8:6);burst(x,y-44,30,col,8)}
   if(m.motif==='lifeArrow'){path([[x-28,y+26],[x+20,y-22],[x+8,y-22]],col,3)}
   if(m.motif==='lifeBlade'){path([[x,y+25],[x,y-38],[x-7,y-26],[x,y-38],[x+7,y-26]],col,3);path([[x-12,y+9],[x+12,y+9]],col,2)}
   if(m.motif==='greatHeal'){ring(x,p.y-12,46,12,col,3);burst(x,y-40,24,col,8)}
   if(m.motif==='breath'){ring(x,y+10,25+12*pulse,33+8*pulse,col,2)}
   if(m.motif==='speed'){for(let k=0;k<4;k++)path([[x-dir*(40+k*4),y-22+k*14],[x-dir*10,y-25+k*14]],col,2)}
   if(m.motif==='will'||m.motif==='imbue'){for(let k=0;k<5;k++)path([[x+(k-2)*12,y+29],[x+(k-2)*10,y-18-7*(k%2)]],col,2)}
   if(m.motif==='purify'||m.motif==='cleanse'){burst(x,y,32,col,m.motif==='purify'?12:6);ring(x,y,20+16*pulse,28+16*pulse,col,1.5)}
   if(m.motif==='lotus'||m.motif==='leafward'||m.motif==='renew'){for(let k=0;k<4;k++)ring(x+(k-1.5)*12,y+29,11,19,col,1.5)}
   if(m.motif==='transfer'||m.motif==='drain'){path([[to.x,to.y],[mix(to.x,x,.5),mix(to.y,y,.5)-20],[x,y]],col,2)}
  }
  if(m.down){const q=clamp((t-(m.contacts.at(-1)??950)+280)/560),a=Math.sin(q*Math.PI);g.globalAlpha=a*.85;const x=to.x,y=to.y;
   if(['chains','seal','deathMark','weak','manaDown','slow'].includes(m.motif)){rune(x,y,32,col,t*.001,m.motif==='deathMark'?3:6);for(let k=0;k<3;k++)ring(x,y+18*k-18,36,8,col,2)}
   else for(let k=0;k<3;k++)path([[x-10,y-22+k*17],[x,y-10+k*17],[x+10,y-22+k*17]],col,2.5);
  }
  g.restore()
 }
 function drawDamageNumbers(now){
  for(let j=damageNumbers.length-1;j>=0;j--){const d=damageNumbers[j],age=now-d.start;if(age>=1100)damageNumbers.splice(j,1)}
  for(const d of damageNumbers){const age=Math.max(0,now-d.start),q=clamp(age/1100),pop=age<130?1+.26*Math.sin(Math.PI*age/130):1;
   const x=d.x+d.offset,y=d.y-32*smooth(q);g.save();g.translate(x,y);g.scale(pop,pop);g.globalAlpha=age<780?1:clamp((1100-age)/320);
   g.font='900 38px system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#211811';g.lineWidth=7;
   const label=d.amount>0?'−'+d.amount+' HP':'CHẶN';if(!d.amount)g.font='900 28px system-ui, sans-serif';
   g.strokeText(label,0,0);g.fillStyle=d.amount>0?'#ff6659':'#b8ddff';g.fillText(label,0,0);g.restore()
  }
 }
 function frame(now){if(!enabled)return;g.clearRect(0,0,W,H);homes.forEach((h,i)=>{if(i!==1||monster!=='abyssBoss')platform(h)});const p=[move(0,now),move(1,now)];const order=p[0].y>p[1].y?[1,0]:[0,1];for(const i of order)if(!dead.has(i))paintActor(i,p[i],now);for(let i=0;i<2;i++)if(!dead.has(i))effect(i,p[i],p[1-i]);for(let i=0;i<2;i++){const a=p[i].hit;if(a>0&&!dead.has(i)){g.save();g.globalAlpha=a;g.strokeStyle='#f4d6a2';g.lineWidth=2;for(let j=0;j<6;j++){const z=j*Math.PI/3,x=p[i].x,y=p[i].y-65;g.beginPath();g.moveTo(x+Math.cos(z)*10,y+Math.sin(z)*10);g.lineTo(x+Math.cos(z)*(22+13*(1-a)),y+Math.sin(z)*(22+13*(1-a)));g.stroke()}g.restore()}}for(const r of rescues){const t=Math.max(0,now-r.start),s=DeathAmbulance.state(t,r.home);if(s.done)continue;DeathAmbulance.van(g,s,t);DeathAmbulance.patient(g,s,r.home,r.image,r.side);DeathAmbulance.door(g,s)}for(const r of cauldrons){const t=Math.max(0,now-r.start);DeathCauldron.draw(g,t,r.home,r.id)}if(bossDeath){const q=clamp((now-bossDeath.start)/900);if(q<1){g.save();g.globalAlpha=1-q;g.translate(590,270+90*q);g.scale(.46,.46);g.translate(-450,-520);AbyssSkeleton.draw(g,now,AbyssSkeleton.pose(null,now,false));g.restore()}else bossDeath=null}drawDamageNumbers(now);raf=requestAnimationFrame(frame)}
 return {
 start(id){this.stop();monster=id||null;bossSide=-1;enabled=true;raf=requestAnimationFrame(frame)},
 stop(){enabled=false;if(raf)cancelAnimationFrame(raf);raf=0;motions.fill(null);hitAt.fill(-Infinity);dead.clear();bossDeath=null;rescues.length=0;cauldrons.length=0;damageNumbers.length=0;g.clearRect(0,0,W,H)},
 play(i,a){if(!enabled)return {duration:0,apply:0};if(i===1&&monster==='abyssBoss'&&(a.id==='attack'||a.id==='class')){const kind=a.id==='class'?'skill':'attack';if(kind==='attack')bossSide*=-1;const duration=AbyssSkeleton.duration(kind),apply=AbyssSkeleton.contact(kind);motions[i]={duration,apply,contacts:[apply],start:performance.now(),bossKind:kind,bossSide,melee:false,offensive:true,clash:false,lastHit:-1};return {duration,apply,contacts:[apply]}}const profile=i===1&&monster?'monster':actorProfile(i),plan=SkillAnimation.plan(a,profile);motions[i]={...plan,start:performance.now(),kind:plan.recover?'recover':plan.normal?'attack':'skill',clash:false,lastHit:-1};const other=motions[1-i];if(plan.offensive&&other?.offensive&&Math.abs(other.start-motions[i].start)<50){other.clash=true;motions[i].clash=true}return {duration:plan.duration,apply:plan.apply,contacts:plan.contacts}},

 death(ids){
  if(!enabled)return 0;let delay=0;const now=performance.now();
  for(const i of ids){if(dead.has(i))continue;
   if(i===1&&monster==='abyssBoss'){dead.add(i);motions[i]=null;hitAt[i]=-Infinity;bossDeath={start:now+delay};delay+=980;continue}if(i===1&&monster){dead.add(i);motions[i]=null;hitAt[i]=-Infinity;cauldrons.push({id:monster,home:{...homes[i]},start:now+delay});delay+=DeathCauldron.DURATION+80;continue}
   const w=frames[i].contentWindow,src=frames[i].contentDocument?.getElementById('rigCanvas');
   if(!src)continue;w.renderBattlePose(null);const image=document.createElement('canvas');image.width=src.width;image.height=src.height;image.getContext('2d').drawImage(src,0,0);
   dead.add(i);motions[i]=null;hitAt[i]=-Infinity;
   rescues.push({side:i,home:{...homes[i]},image,start:now+delay});delay+=DeathAmbulance.DURATION+80;
  }return delay;
 },
 damage(i,amount,absorbed=0){
  if(!enabled||!Number.isInteger(i)||i<0||i>1||!Number.isFinite(amount)||amount<0||(!amount&&!absorbed))return;
  const now=performance.now(),p=move(i,now),isMonster=i===1&&monster,head=isMonster?(monster==='abyssBoss'?255:monster==='skeleton'?155:monster==='spider'?80:112):165;
  const recent=damageNumbers.filter(d=>d.side===i&&now-d.start<650).length,offset=recent===0?0:(recent%2?1:-1)*Math.min(90,40*Math.ceil(recent/2));
  damageNumbers.push({side:i,amount,start:now,x:Math.max(90,Math.min(W-90,p.x)),y:Math.max(48,p.y-head*p.k/.62-10-recent*22),offset});
 },
 hit(i){hitAt[i]=performance.now()}
 }
}
