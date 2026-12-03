// Ambulance pickup: original hand-painted-style Canvas artwork, no external image assets.
// The van faces left and never reverses. The extraction takes just 150 ms.
const DeathAmbulance=(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
 const FALL=190,ARRIVE=790,OPEN=900,PICKUP=1050,CLOSE=1150,DURATION=1810;
 function state(t,h){
  const k=h.k/.62,stop=h.x-38*k,right=800+132*k,left=-135*k;
  let x=t<ARRIVE?mix(right,stop,smooth((t-FALL)/(ARRIVE-FALL))):t<CLOSE?stop:mix(stop,left,smooth((t-CLOSE)/(DURATION-CLOSE)));
  const door=t<ARRIVE?0:t<OPEN?smooth((t-ARRIVE)/(OPEN-ARRIVE)):t<PICKUP?1:t<CLOSE?1-smooth((t-PICKUP)/(CLOSE-PICKUP)):0;
  const pull=smooth((t-OPEN)/(PICKUP-OPEN)),fall=smooth(t/FALL);
  return {x,y:h.y-8*k,k,door,pull,fall,visible:t>=FALL&&t<DURATION,bodyVisible:t<PICKUP,done:t>=DURATION};
 }
 function shape(g,points,fill,stroke='#443c35',w=2){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineJoin='round';g.stroke()}}
 function oval(g,x,y,rx,ry,fill,stroke=null,w=1.5){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
 function line(g,points,color,width=2){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke()}
 function cross(g,x,y,s){shape(g,[[x-s*.3,y-s],[x+s*.3,y-s],[x+s*.3,y-s*.3],[x+s,y-s*.3],[x+s,y+s*.3],[x+s*.3,y+s*.3],[x+s*.3,y+s],[x-s*.3,y+s],[x-s*.3,y+s*.3],[x-s,y+s*.3],[x-s,y-s*.3],[x-s*.3,y-s*.3]],'#b44943',null)}
 function van(g,s,t){
  if(!s.visible)return;g.save();g.translate(s.x,s.y);g.scale(s.k,s.k);
  oval(g,0,2,112,9,'#211b185c');
  const body=g.createLinearGradient(0,-111,0,-17);body.addColorStop(0,'#f6e8cb');body.addColorStop(.58,'#ded1b7');body.addColorStop(1,'#a99e87');
  shape(g,[[-110,-21],[-112,-57],[-99,-65],[-82,-94],[-51,-99],[-45,-112],[99,-112],[112,-102],[115,-26],[105,-16],[-102,-16]],body,'#493d34',3);
  shape(g,[[-103,-55],[-96,-62],[-79,-91],[-53,-93],[-53,-56]],'#536669','#443f38',2);
  shape(g,[[-92,-65],[-78,-87],[-59,-88],[-59,-73]],'#b4c8c7',null);
  shape(g,[[-46,-99],[94,-99],[101,-93],[101,-26],[-46,-26]],'#e7d8ba','#9b8d77',1.6);
  shape(g,[[-109,-43],[112,-43],[112,-31],[-109,-31]],'#b84942',null);
  line(g,[[-109,-42],[111,-42]],'#df7464',1.5);
  shape(g,[[-44,-83],[-20,-83],[-20,-55],[-44,-55]],'#768b8d','#615c52',1.6);
  line(g,[[-43,-82],[-22,-60]],'#b7c5bf',2);
  cross(g,1,-71,13);
  // Open side loading door. The dark opening is kept independent of the swinging door.
  shape(g,[[17,-98],[72,-98],[72,-24],[17,-24]],'#3d3932','#625b4d',2);
  shape(g,[[21,-91],[67,-91],[67,-55],[21,-55]],'#615f54',null);
  line(g,[[20,-37],[68,-37]],'#aca38b',3);
  // bumper, grille, headlamp and tail light
  shape(g,[[-115,-27],[-101,-27],[-101,-16],[-117,-16]],'#7f8178','#4c4a42',2);
  shape(g,[[101,-26],[117,-26],[117,-17],[101,-17]],'#8e8b7d','#4c4a42',2);
  shape(g,[[-111,-57],[-101,-57],[-101,-47],[-111,-47]],'#f1d99a','#81724f',1.4);
  shape(g,[[106,-61],[113,-61],[113,-46],[106,-46]],'#9e433a','#664337',1.3);
  line(g,[[-99,-34],[-77,-34]],'#6c685c',2);
  for(const x of [-75,74]){oval(g,x,-17,20,20,'#292a26','#51483f',2.5);oval(g,x,-17,11,11,'#9b9a8b','#45443c',1.7);const spin=(s.x*.15);for(let j=0;j<4;j++){let a=spin+j*Math.PI/2;line(g,[[x,-17],[x+Math.cos(a)*8,-17+Math.sin(a)*8]],'#66665c',2)}oval(g,x,-17,3,3,'#d5c9ae')}
  // Small alternating roof beacons, not a full-screen flash.
  shape(g,[[-60,-112],[-25,-112],[-25,-117],[-60,-117]],'#514c42','#433c34',1.5);
  const blink=Math.floor(t/115)%2;shape(g,[[-59,-117],[-57,-125],[-43,-125],[-41,-117]],blink?'#f1947f':'#a74a40','#6c4239',1.4);shape(g,[[-40,-117],[-38,-125],[-27,-125],[-25,-117]],blink?'#547c9b':'#9cc5e0','#40566a',1.4);
  // Fine painted scratches and grain, deterministic.
  g.globalAlpha=.17;for(let j=0;j<24;j++){const xx=-96+(j*53)%197,yy=-49+(j*17)%22;line(g,[[xx,yy],[xx+5,yy-1]],'#77634e',.6)}g.globalAlpha=1;
  g.restore()
 }
 function door(g,s){
  if(!s.visible)return;g.save();g.translate(s.x,s.y);g.scale(s.k,s.k);
  const d=s.door,width=55*(1-.84*d),lift=7*d;
  shape(g,[[17,-98],[17+width,-98-lift],[17+width,-24-lift],[17,-24]],'#e5d9bf','#675b4a',2);
  shape(g,[[17,-43],[17+width,-43-lift],[17+width,-32-lift],[17,-32]],'#b84942',null);
  if(width>21){shape(g,[[23,-91],[11+width,-91-lift],[11+width,-65-lift],[23,-65]],'#789091','#615a4c',1.3);line(g,[[11+width,-49-lift],[15+width,-49-lift]],'#4e493e',2.4)}
  // A quick pair of sleeves/hands reaches out while the character is pulled.
  if(d>.9&&s.pull>0&&s.pull<1){const reach=1-s.pull;line(g,[[27,-56],[31+20*reach,-37],[38+32*reach,-21]],'#eee1cd',7);oval(g,38+32*reach,-21,4,4,'#c5a483','#6d5848',1.2)}
  g.restore()
 }
 function patient(g,s,h,img,side){
  if(!s.bodyVisible||!img)return;
  const q=s.pull,angle=-Math.PI*.48*s.fall,baseX=h.x,baseY=h.y-14;
  const x=mix(baseX,s.x+43*s.k,q),y=mix(baseY,s.y-61*s.k,q),k=h.k*(1-.22*q);
  g.save();if(q>.55){g.beginPath();g.rect(s.x+17*s.k,s.y-98*s.k,55*s.k,75*s.k);g.clip()}
  g.translate(x,y);g.rotate(angle);g.scale(side===0?k:-k,k);
  // Rotating about the hips places the whole fallen sprite horizontally, not just the torso.
  const pivotY=mix(434,285,s.fall);
  g.drawImage(img,-340,-pivotY);g.restore()
 }
 return {DURATION,state,van,door,patient};
})();