// Shared battlefield presentation. The combat engine owns damage and turn resolution.
function createBattleStage(canvas,frames){
 const g=canvas.getContext('2d'),W=800,H=500,homes=[{x:220,y:421,k:.62},{x:591,y:252,k:.54}],motions=[null,null],hitAt=[-Infinity,-Infinity];
 let enabled=false,monster=null,raf=0;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
 const actorProfile=i=>{try{return frames[i].contentWindow.eval("equipped.sword ? weapon().profile : 'slash'")}catch{return 'slash'}};
 function move(i,now){
  const m=motions[i],h=homes[i],o=homes[1-i];let q=0,t=null;
  if(m){t=clamp(now-m.start,0,m.duration);const n=t/m.duration;if(m.melee){const approach=m.kind==='skill'?.56:.16,arrive=m.kind==='skill'?.73:.47,leave=m.kind==='skill'?.81:.65;q=n<approach?0:n<arrive?smooth((n-approach)/(arrive-approach)):n<leave?1:1-smooth((n-leave)/(1-leave))}if(t>=m.duration){motions[i]=null;t=null;q=0}}
  const dx=o.x-h.x,dy=o.y-h.y,dist=Math.hypot(dx,dy),gap=i===1&&monster?92:100,travel=Math.max(0,dist-gap)*(m?.clash?.5:1);
  let x=h.x+dx/dist*travel*q,y=h.y+dy/dist*travel*q;
  const hit=clamp(1-(now-hitAt[i])/250);x+=(i?1:-1)*Math.sin(hit*Math.PI*5)*hit*9;
  return {x,y,k:mix(h.k,o.k,q),q,t,m,hit};
 }
 function ellipse(x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill()}
 function platform(h){ellipse(h.x,h.y+5,100*h.k/.62,20*h.k/.62,'#514938');const z=g.createLinearGradient(0,h.y-17,0,h.y+19);z.addColorStop(0,'#b4a685');z.addColorStop(1,'#82745a');ellipse(h.x,h.y,100*h.k/.62,20*h.k/.62,z);g.strokeStyle='#6a5b43';g.lineWidth=1.6;g.stroke()}
 function paintActor(i,p,now){
  ellipse(p.x,p.y+2,46*p.k/.62,8*p.k/.62,'#26221965');
  g.save();g.translate(p.x,p.y);g.scale(i===0?p.k:-p.k,p.k);
  if(p.hit>0)g.globalAlpha=.8+.2*Math.cos(p.hit*18);
  if(i===1&&monster){BattleMonsters.draw(g,monster,p.t===null||!p.m?.melee?null:p.t*1000/p.m.duration,now)}
  else{const c=frames[i].contentDocument?.getElementById('rigCanvas');if(c)g.drawImage(c,-340,-434)}
  g.restore();
  if(p.m&&p.t!==null&&p.m.kind==='recover'){const n=p.t/p.m.duration;g.save();g.globalAlpha=Math.sin(n*Math.PI)*.8;for(let k=0;k<5;k++){let a=k*Math.PI*2/5;ellipse(p.x+Math.cos(a)*25,p.y-60-45*n+Math.sin(a)*8,3,3,'#8dd2ee')}g.restore()}
 }
 function effect(i,p,other){
  if(!p.m||p.t===null)return;const n=p.t/p.m.duration;
  const contact=p.m.kind==='skill'?1400/1800:.57;if(p.m.ranged&&n>contact-.23&&n<contact){let q=smooth((n-contact+.23)/.23),x=mix(p.x,other.x,q),y=mix(p.y-70,other.y-60,q);g.save();g.strokeStyle=p.m.profile==='bow'?'#e5d6ac':'#8fc9ef';g.lineWidth=3;g.beginPath();g.moveTo(x-(i? -1:1)*22,y+7);g.lineTo(x,y);g.stroke();if(p.m.profile!=='bow')ellipse(x,y,7,7,'#c5e7ff');g.restore()}
  if(p.m.melee&&n>contact-.14&&n<contact+.08&&!(i===1&&monster==='slime')){let a=(n-contact+.14)/.22;g.save();g.translate(p.m.clash?(p.x+other.x)/2:other.x+(i?30:-30),p.m.clash?(p.y+other.y)/2-57:other.y-57);g.scale(i?-1:1,1);g.globalAlpha=Math.sin(a*Math.PI)*.76;g.strokeStyle='#f1dec1';g.lineWidth=5;g.beginPath();g.moveTo(-38,-42);g.quadraticCurveTo(34,-27,22,35);g.stroke();g.restore()}
 }
 function frame(now){if(!enabled)return;g.clearRect(0,0,W,H);homes.forEach(platform);const p=[move(0,now),move(1,now)];const order=p[0].y>p[1].y?[1,0]:[0,1];for(const i of order)paintActor(i,p[i],now);for(let i=0;i<2;i++)effect(i,p[i],p[1-i]);for(let i=0;i<2;i++){const a=p[i].hit;if(a>0){g.save();g.globalAlpha=a;g.strokeStyle='#f4d6a2';g.lineWidth=2;for(let j=0;j<6;j++){const z=j*Math.PI/3,x=p[i].x,y=p[i].y-65;g.beginPath();g.moveTo(x+Math.cos(z)*10,y+Math.sin(z)*10);g.lineTo(x+Math.cos(z)*(22+13*(1-a)),y+Math.sin(z)*(22+13*(1-a)));g.stroke()}g.restore()}}raf=requestAnimationFrame(frame)}
 return {
 start(id){this.stop();monster=id||null;enabled=true;raf=requestAnimationFrame(frame)},
 stop(){enabled=false;if(raf)cancelAnimationFrame(raf);raf=0;motions.fill(null);hitAt.fill(-Infinity);g.clearRect(0,0,W,H)},
 play(i,a){if(!enabled)return;const profile=i===1&&monster?'monster':actorProfile(i),offensive=!!a.effect?.coef,kind=a.id==='recover'?'recover':a.id==='attack'?'attack':'skill',ranged=offensive&&['bow','magic'].includes(profile),melee=offensive&&!ranged;
 const duration=kind==='recover'?320:kind==='attack'?1000:1800;motions[i]={start:performance.now(),duration,melee,ranged,kind,profile,clash:false};const other=motions[1-i];if(melee&&other?.melee&&Math.abs(other.start-motions[i].start)<50){other.clash=true;motions[i].clash=true}if(!(i===1&&monster)){const w=frames[i].contentWindow;if(kind==='attack')w.startAttack();else if(kind==='skill')w.startSkill()}},
 hit(i){hitAt[i]=performance.now()}
 }
}
