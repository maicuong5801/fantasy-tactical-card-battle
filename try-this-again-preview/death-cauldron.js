// Comic monster defeat. Reuses the exact Bestiary model, no injury or gore.
const DeathCauldron=(()=>{
 const DURATION=1150,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
 function state(t,h){const pop=smooth((t-100)/140),q=clamp((t-240)/230),settle=clamp((t-470)/680),shake=t>=470?Math.sin((t-470)*.038)*4*(1-settle):0;return {x:h.x,y:h.y,k:h.k/.54,pop,q,settle,shake,monsterVisible:t<470,done:t>=DURATION}}
 function shape(g,fn,fill,stroke=null,w=2){g.beginPath();fn(g);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke()}}
 function oval(g,x,y,rx,ry,fill,stroke=null,w=2){shape(g,c=>c.ellipse(x,y,rx,ry,0,0,Math.PI*2),fill,stroke,w)}
 function line(g,pts,col,w){shape(g,c=>{pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))},null,col,w)}
 function grad(g,x,y,X,Y,stops){const a=g.createLinearGradient(x,y,X,Y);for(const [n,c] of stops)a.addColorStop(n,c);return a}
 function potBase(g,t,s){
  if(!s.pop)return;g.save();g.translate(s.x+s.shake,s.y);g.scale(s.k*s.pop,s.k*s.pop);
  oval(g,0,4,61,9,'#28221c77');
  // Rough stacked firewood with glowing ends.
  for(const sign of [-1,1]){g.save();g.scale(sign,1);shape(g,c=>{c.moveTo(-39,1);c.lineTo(31,-20);c.lineTo(39,-10);c.lineTo(-30,12);c.closePath()},'#6f4934','#392d24',2.5);oval(g,-34,6,7,5,'#ba8d59','#533b2c',1.7);line(g,[[-24,3],[25,-13]],'#a57846',1.3);g.restore()}
  for(let i=0;i<5;i++){let x=(i-2)*15,h=29+8*Math.sin(t*.019+i*1.9);shape(g,c=>{c.moveTo(x-11,2);c.quadraticCurveTo(x-18,-11,x-5,-h*.65);c.quadraticCurveTo(x+1,-h*.82,x-2,-h);c.quadraticCurveTo(x+17,-h*.56,x+11,2);c.closePath()},grad(g,0,-h,0,3,[[0,'#f8c269'],[.5,'#ed8842'],[1,'#b94b32']]),'#8f452e',1);shape(g,c=>{c.moveTo(x-5,0);c.quadraticCurveTo(x-9,-9,x+2,-h*.58);c.quadraticCurveTo(x+8,-8,x+5,0);c.closePath()},'#ffe3a0')}
  for(const x of [-37,37])shape(g,c=>{c.moveTo(x-7,-22);c.lineTo(x-9,-3);c.lineTo(x+2,0);c.lineTo(x+7,-25);c.closePath()},'#46433b','#292820',2);
  // Deep rim and back interior: the monster is drawn between the back and front.
  for(const x of [-57,57])oval(g,x,-66,12,10,'#736d5b','#302e29',4);
  oval(g,0,-65,57,18,'#6c6d63','#302e29',3);
  oval(g,0,-65,49,12,'#292923','#161916',2);
  oval(g,0,-63,43,8,'#8c925d');
  g.restore()
 }
 function patient(g,t,s,h,id){
  if(!s.monsterVisible)return;const q=s.q,arc=Math.sin(Math.PI*q),bodyScale=h.k*(1-.93*smooth((q-.45)/.55)),x=s.x+(t<100?Math.sin(t*.11)*3:0),y=t<240?h.y:h.y-41*s.k*smooth(q)-90*s.k*arc;
  g.save();
  // Once it reaches the mouth, only the portion inside the cauldron opening is visible.
  if(q>.65){g.beginPath();g.rect(s.x-50*s.k,s.y-190*s.k,100*s.k,130*s.k);g.clip()}
  g.translate(x,y);g.rotate(-.22*arc);g.scale(-bodyScale,bodyScale);BattleMonsters.draw(g,id,null,t);g.restore()
 }
 function potFront(g,t,s){
  if(!s.pop)return;g.save();g.translate(s.x+s.shake,s.y);g.scale(s.k*s.pop,s.k*s.pop);
  shape(g,c=>{c.moveTo(-57,-65);c.quadraticCurveTo(-60,-44,-42,-26);c.quadraticCurveTo(0,-10,42,-26);c.quadraticCurveTo(60,-44,57,-65);c.quadraticCurveTo(0,-43,-57,-65);c.closePath()},grad(g,-53,-65,45,-20,[[0,'#77766a'],[.34,'#55564d'],[1,'#34372f']]),'#272821',3);
  shape(g,c=>{c.moveTo(-57,-65);c.quadraticCurveTo(0,-44,57,-65);c.lineTo(56,-57);c.quadraticCurveTo(0,-37,-56,-57);c.closePath()},'#8c8976','#393a32',1.8);
  shape(g,c=>{c.moveTo(-46,-49);c.quadraticCurveTo(-30,-38,-17,-39);c.quadraticCurveTo(-29,-25,-36,-33);c.closePath()},'#a8a18a65');
  for(let j=0;j<24;j++){const x=-37+(j*37)%74,y=-44+(j*13)%14;line(g,[[x,y],[x+3,y-1]],j%2?'#a5a18b35':'#27282155',.8)}
  if(t>=470){const q=s.settle;
   for(let i=0;i<5;i++){const a=clamp(q*1.35-i*.07);if(!a)continue;const x=(i-2)*11+Math.sin(a*5+i)*10,y=-78-a*(43+i*5);g.globalAlpha=Math.sin(Math.PI*a)*.7;oval(g,x,y,11+a*8,8+a*7,'#e3d9c0');oval(g,x+6,y-4,8+a*4,7+a*3,'#d0c9b4');g.globalAlpha=1}
   for(let i=0;i<4;i++){const a=(q*2.4+i*.25)%1;g.globalAlpha=Math.sin(Math.PI*a)*.7;oval(g,(i-1.5)*18,-65-a*12,3+a*3,2+a*2,'#bfc58a');g.globalAlpha=1}
  }
  g.restore()
 }
 function draw(g,t,h,id){const s=state(t,h);if(s.done)return;potBase(g,t,s);patient(g,t,s,h,id);potFront(g,t,s)}
 return {DURATION,state,draw};
})();