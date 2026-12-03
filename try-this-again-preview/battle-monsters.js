// Reuse approved Bestiary drawings and local skeletal poses without a second scenery or UI.
const BattleMonsters=(()=>{
const HOME=285,FLOOR=447,TARGET=690,HIT=596,DURATION=1000,SLIME_SCALE=.7,idle=true;
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)), lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>{t=clamp(t);return t*t*(3-2*t)}, easeOut=t=>1-(1-clamp(t))**3;
function path(g,fn,fill,stroke=null,width=1){g.beginPath();fn(g);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.stroke()}}
function oval(g,x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);g.fillStyle=fill;g.fill()}
function line(g,fn,color,width){path(g,fn,null,color,width)}
function grad(g,x0,y0,x1,y1,stops){const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([n,c])=>gr.addColorStop(n,c));return gr}
function rad(g,x0,y0,r0,x1,y1,r1,stops){const gr=g.createRadialGradient(x0,y0,r0,x1,y1,r1);stops.forEach(([n,c])=>gr.addColorStop(n,c));return gr}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}

function silhouette(c){
 c.moveTo(-121,-30);c.bezierCurveTo(-128,-65,-103,-108,-75,-130);
 c.bezierCurveTo(-51,-150,-24,-155,0,-155);
 c.bezierCurveTo(24,-155,51,-150,75,-130);
 c.bezierCurveTo(103,-108,128,-65,121,-30);
 c.bezierCurveTo(116,-7,91,2,55,4);
 c.bezierCurveTo(26,6,-26,6,-55,4);
 c.bezierCurveTo(-91,2,-116,-7,-121,-30);c.closePath();
}
function drawSlime(g,x,y,sx=1,sy=1,rotation=0,face=0){
 g.save();g.translate(x,y);g.rotate(rotation);g.scale(sx,sy);
 // Rounded anime jelly silhouette, pale blue shell and a softer blue inner volume.
 path(g,silhouette,grad(g,-30,-155,36,5,[[0,'#c2e6f1'],[.48,'#a7d9ee'],[.82,'#8fc8e5'],[1,'#87c7df']]));
 g.save();g.beginPath();silhouette(g);g.clip();
 path(g,c=>{c.moveTo(-105,-32);c.bezierCurveTo(-112,-51,-80,-65,-61,-84);c.bezierCurveTo(-46,-99,-26,-119,8,-115);c.bezierCurveTo(41,-113,68,-96,69,-74);c.bezierCurveTo(72,-59,61,-52,57,-43);c.bezierCurveTo(87,-49,111,-38,107,-23);c.bezierCurveTo(101,-4,56,0,3,0);c.bezierCurveTo(-52,1,-99,-9,-105,-32);c.closePath()},grad(g,-31,-115,26,1,[[0,'#8fb6df'],[.55,'#79a8d2'],[1,'#78b3db']]));
 // Thin, diffuse blue rim at the flattened contact with the ground.
 path(g,c=>{c.moveTo(-110,-21);c.bezierCurveTo(-89,-4,-45,2,0,2);c.bezierCurveTo(45,2,89,-4,110,-21);c.bezierCurveTo(94,-1,68,5,0,6);c.bezierCurveTo(-68,5,-94,-1,-110,-21);c.closePath()},'#c0edf0a0');
 // Two restrained painted highlights instead of a glass-like white glare.
 g.save();g.translate(-67,-112);g.rotate(-.68);oval(g,0,0,23,9,'#edfaff74');g.restore();
 oval(g,-98,-83,5.5,7.5,'#edfaff65');
 // Fine, deterministic matte grain is fixed to the body during squash and stretch.
 const grain=rng(1709);for(let i=0;i<680;i++){const xx=-125+grain()*250,yy=-155+grain()*162,r=.35+grain()*.65;oval(g,xx,yy,r,r*.7,i%2?'#e0f3f41b':'#315a801b')}
 g.restore();
 path(g,silhouette,null,'#527da9',2.1);
 // Low, expressive closed eyes; no cheeks, pupils, mouth or teeth.
 const fx=face*10,ey=-38;
 if(face){line(g,c=>{c.moveTo(-48+fx,ey-11);c.quadraticCurveTo(-31+fx,ey-5,-14+fx,ey+2);c.moveTo(14+fx,ey+2);c.quadraticCurveTo(31+fx,ey-5,48+fx,ey-11)},'#365e8b',2.6)}
 else{line(g,c=>{c.moveTo(-48+fx,ey-5);c.quadraticCurveTo(-33+fx,ey-12,-16+fx,ey-2);c.moveTo(16+fx,ey-2);c.quadraticCurveTo(33+fx,ey-12,48+fx,ey-5)},'#426e9f',2.4)}
 g.restore();
}

// Spider: articulated chitin segments with tapered curved limbs, painted grain and low highlights.
// Local coordinates are anchored to the floor; eight feet are independently animated.
const SPIDER_SCALE=.88;
const spiderLegs=[
 {a:[-23,-92],k:[-94,-143],h:[-151,-107],f:[-170,-32],far:true},
 {a:[-6,-91],k:[-54,-153],h:[-105,-118],f:[-117,-52],far:true},
 {a:[18,-91],k:[65,-139],h:[105,-103],f:[119,-42],far:true},
 {a:[33,-82],k:[113,-119],h:[149,-76],f:[158,-20],far:true},
 {a:[-26,-76],k:[-111,-115],h:[-144,-62],f:[-164,-1],far:false},
 {a:[-9,-73],k:[-66,-108],h:[-87,-48],f:[-105,0],far:false},
 {a:[14,-72],k:[82,-103],h:[96,-49],f:[105,0],far:false},
 {a:[31,-76],k:[132,-96],h:[153,-45],f:[173,-1],far:false}
];
function chitinSegment(g,a,b,r0,r1,far){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),nx=-dy/d,ny=dx/d;
 const A=[a[0]+nx*r0,a[1]+ny*r0],B=[b[0]+nx*r1,b[1]+ny*r1],C=[b[0]-nx*r1,b[1]-ny*r1],D=[a[0]-nx*r0,a[1]-ny*r0];
 const fill=grad(g,(a[0]+b[0])/2-nx*r0,(a[1]+b[1])/2-ny*r0,(a[0]+b[0])/2+nx*r0,(a[1]+b[1])/2+ny*r0,far?[[0,'#69605b'],[.38,'#50463e'],[1,'#2f2929']]:[[0,'#9a836b'],[.28,'#6f5c4e'],[.67,'#4c3b35'],[1,'#302827']]);
 path(g,c=>{c.moveTo(...A);c.quadraticCurveTo((A[0]+B[0])/2+nx*2,(A[1]+B[1])/2+ny*2,...B);c.lineTo(...C);c.quadraticCurveTo((C[0]+D[0])/2-nx,(C[1]+D[1])/2-ny,...D);c.closePath()},fill,'#2b2424',1.6);
 line(g,c=>{c.moveTo(a[0]-nx*r0*.53,a[1]-ny*r0*.53);c.lineTo(b[0]-nx*r1*.5,b[1]-ny*r1*.5)},far?'#a7997f32':'#c1aa8e68',1.2);
 // Small backward-facing spines along the shell, not uniform hair lines.
 for(let i=1;i<=3;i++){const q=i/4,xx=lerp(a[0],b[0],q),yy=lerp(a[1],b[1],q),rr=lerp(r0,r1,q);path(g,c=>{c.moveTo(xx-nx*rr,yy-ny*rr);c.lineTo(xx-nx*(rr+4)-dx/d*5,yy-ny*(rr+4)-dy/d*5);c.lineTo(xx-nx*rr+dx/d*4,yy-ny*rr+dy/d*4);c.closePath()},far?'#4a403b':'#665045','#362c28',.7)}
}
function spiderLeg(g,l,i,p){
 const stride=p.stride||0,raise=p.raise||0,bob=p.bob||0,t=p.t||0;
 const step=Math.sin(t*19+i*Math.PI*.83)*stride,lift=Math.max(0,Math.sin(t*19+i*Math.PI*.83))*stride*15;
 const front=i===3||i===7,shift=front?raise:0;
 const a=[l.a[0],l.a[1]+bob],k=[l.k[0]+step*9+shift*6,l.k[1]+bob*.45-shift*27],h=[l.h[0]+step*15+shift*24,l.h[1]-lift-shift*28],f=[l.f[0]+step*22+shift*43,l.f[1]-lift-shift*53];
 chitinSegment(g,a,k,10,7,l.far);oval(g,k[0],k[1],7.2,7.2,l.far?'#574a42':'#7c6653');
 chitinSegment(g,k,h,7,4.5,l.far);chitinSegment(g,h,f,4.7,.65,l.far);
}
function abdomenShape(c){c.moveTo(-92,-90);c.bezierCurveTo(-107,-126,-78,-157,-44,-158);c.bezierCurveTo(-7,-159,15,-139,12,-112);c.bezierCurveTo(14,-82,-12,-59,-47,-61);c.bezierCurveTo(-73,-61,-87,-73,-92,-90);c.closePath()}
function headShape(c){c.moveTo(-25,-96);c.bezierCurveTo(-23,-121,-1,-137,24,-131);c.bezierCurveTo(51,-128,69,-110,69,-85);c.bezierCurveTo(66,-59,45,-53,22,-55);c.bezierCurveTo(-4,-56,-27,-71,-25,-96);c.closePath()}
function paintShell(g,shape,fill,seed,box){path(g,shape,fill,'#2d2625',2.6);g.save();g.beginPath();shape(g);g.clip();const rand=rng(seed);for(let i=0;i<480;i++){const x=box[0]+rand()*box[2],y=box[1]+rand()*box[3],rr=.35+rand()*.85;oval(g,x,y,rr,rr*.75,i%2?'#e1c7a021':'#1f161b35')}g.restore()}
function drawSpider(g,x,y,scale=SPIDER_SCALE,p={}){
 g.save();g.translate(x,y);g.scale(scale,scale);
 // Screen-right legs behind body; screen-left legs in foreground.
 for(const i of [2,3,6,7])spiderLeg(g,spiderLegs[i],i,p);
 g.save();g.translate(0,p.bob||0);
 paintShell(g,abdomenShape,rad(g,-59,-139,3,-44,-113,63,[[0,'#9d8873'],[.35,'#796458'],[.72,'#59443c'],[1,'#392c2b']]),492,[-104,-161,120,104]);
 // Subtle segmented markings conform to the volume, like natural chitin.
 g.save();g.beginPath();abdomenShape(g);g.clip();for(let i=0;i<4;i++){const xx=-79+i*18;line(g,c=>{c.moveTo(xx,-148+i*1.5);c.bezierCurveTo(xx+16,-135,xx+13,-107,xx-1,-79)},'#352b2b66',3.6);line(g,c=>{c.moveTo(xx+4,-145);c.quadraticCurveTo(xx+18,-125,xx+9,-109)},'#c5a88b40',1.2)}g.restore();
 g.restore();
 for(const i of [0,1,4,5])spiderLeg(g,spiderLegs[i],i,p);
 // Head, eyes and fangs are the topmost layer, sharing the original body bob.
 g.save();g.translate(0,p.bob||0);
 paintShell(g,headShape,rad(g,7,-118,2,23,-90,54,[[0,'#927b68'],[.4,'#6d5446'],[1,'#382c2b']]),791,[-27,-136,99,84]);
 line(g,c=>{c.moveTo(-11,-111);c.quadraticCurveTo(11,-128,34,-118)},'#c9ab8b61',1.8);
 // Eight clustered eyes: four central eyes and two pairs of smaller lateral eyes.
 for(const [xx,yy,rr] of [[18,-91,6],[38,-88,6],[7,-101,3.6],[29,-104,3.6],[48,-98,3.6],[59,-88,2.6],[1,-89,2.5],[11,-82,2.4]]){
 oval(g,xx,yy,rr+1.5,rr+1.1,'#2c2325');oval(g,xx,yy,rr,rr*.85,rad(g,xx-1,yy-2,.2,xx,yy,rr,[[0,'#dd9372'],[.35,'#ae503e'],[1,'#592c32']]));oval(g,xx-rr*.25,yy-rr*.24,Math.max(.5,rr*.17),Math.max(.5,rr*.16),'#e5b59b80')}
 // Two curved chelicerae and pointed fangs, attached below the head.
 const jaw=p.bite||0;
 for(const side of [-1,1]){const xx=33+side*12;g.save();g.translate(xx,-60);g.rotate(side*jaw*.24);
 path(g,c=>{c.moveTo(-7,-9);c.quadraticCurveTo(-12,4,-3,13);c.quadraticCurveTo(7,18,10,3);c.lineTo(7,-10);c.closePath()},grad(g,-9,-10,10,12,[[0,'#89705a'],[1,'#3c2b28']]),'#2c2323',1.5);
 path(g,c=>{c.moveTo(-1,10);c.quadraticCurveTo(3,23,side*5+6,25);c.quadraticCurveTo(2,15,7,9);c.closePath()},'#bfad91','#51433a',1);g.restore()}
 g.restore();
 g.restore();
}
function spiderPose(ms,now=0){
 const p={x:HOME,y:FLOOR,bob:0,stride:0,raise:0,bite:0,t:0,impact:0,phase:'Đang đứng yên.'};
 if(ms===null){p.bob=idle?Math.sin(now*.003)*1.7:0;p.t=now/1000;return p}
 const t=clamp(ms,0,DURATION);p.t=t/1000;const end=590;
 if(t<160){const q=smooth(t/160);p.x=HOME-9*q;p.bob=6*q;p.raise=.45*q;p.phase='Hạ thấp thân lấy đà'}
 else if(t<430){const q=(t-160)/270;p.x=lerp(HOME-9,end,smooth(q));p.stride=Math.sin(Math.PI*q)*1.2;p.bob=6*(1-q)-5*Math.sin(Math.PI*q);p.raise=lerp(.45,1,q);p.phase='Lao tới bằng tám chân'}
 else if(t<550){const q=(t-430)/120;p.x=end+5*Math.sin(Math.PI*q);p.raise=1-smooth(q);p.bite=Math.sin(Math.PI*q);p.bob=7*Math.sin(Math.PI*q);p.impact=1-q;p.phase='Chồm tới cắn'}
 else if(t<910){const q=(t-550)/360;p.x=lerp(end,HOME,smooth(q));p.stride=Math.sin(Math.PI*q)*1.15;p.bob=-3*Math.sin(Math.PI*q);p.phase='Lùi về vị trí'}
 else{p.phase='Ổn định'}
 return p
}


// Skeleton swordsman: individual bones, anatomical joints and a sword attached to the hand.
const SKEL_SCALE=.94;
function bone(g,a,b,w){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.01)return;
 g.save();g.translate(...a);g.rotate(Math.atan2(dy,dx)-Math.PI/2);
 const shape=c=>{c.moveTo(-w*.65,5);c.bezierCurveTo(-w*1.45,1,-w*1.25,-6,-w*.35,-6);c.quadraticCurveTo(0,-3,w*.4,-6);c.bezierCurveTo(w*1.35,-7,w*1.3,2,w*.66,5);c.bezierCurveTo(w*.33,len*.37,w*.32,len*.66,w*.7,len-5);c.bezierCurveTo(w*1.4,len-1,w*1.3,len+6,w*.35,len+6);c.quadraticCurveTo(0,len+3,-w*.35,len+6);c.bezierCurveTo(-w*1.3,len+6,-w*1.4,len-1,-w*.7,len-5);c.bezierCurveTo(-w*.33,len*.66,-w*.33,len*.37,-w*.65,5);c.closePath()};
 path(g,shape,grad(g,-w,0,w,0,[[0,'#b3a38c'],[.28,'#e0d3b8'],[.55,'#c7b89e'],[1,'#7c6c5d']]),'#453b34',1.5);
 line(g,c=>{c.moveTo(-w*.28,8);c.quadraticCurveTo(-w*.18,len*.5,-w*.28,len-8)},'#f0e2c35e',1);
 g.restore();
}
function skeletonSword(g,x,y,ang){
 g.save();g.translate(x,y);g.rotate(ang);
 // Narrow straight rapier, worn edges and a dark swept hilt. Grip pivot unchanged.
 const blade=c=>{c.moveTo(14,-3.7);c.lineTo(38,-3.5);c.lineTo(42,-2.8);c.lineTo(46,-3.4);c.lineTo(97,-2.6);c.lineTo(101,-1.8);c.lineTo(104,-2.5);c.lineTo(135,-1.6);c.lineTo(151,0);c.lineTo(133,1.8);c.lineTo(83,2.6);c.lineTo(79,1.9);c.lineTo(76,2.8);c.lineTo(14,3.7);c.closePath()};
 path(g,blade,grad(g,0,-4,0,4,[[0,'#98968a'],[.26,'#77776c'],[.49,'#b3b0a0'],[.53,'#514b42'],[1,'#847a69']]),'#39332e',1.0);
 g.save();g.beginPath();blade(g);g.clip();
 line(g,c=>{c.moveTo(16,-.8);c.lineTo(137,-.25)},'#ded6b351',.75);
 const rust=rng(627);for(let i=0;i<115;i++){const xx=14+rust()*132,yy=(rust()-.5)*7;oval(g,xx,yy,.45+rust()*2.1,.3+rust()*.9,['#693b29b0','#a25c38a0','#553b30b5','#bc825048'][i%4])}
 for(const [xx,yy,rx,ry] of [[28,2,7,1.6],[55,-2,4,1.3],[87,.8,5,1.2],[118,-1,6,.9]])oval(g,xx,yy,rx,ry,'#855038a0');
 g.restore();
 // Mirror only the hilt about the blade axis: knuckle bow faces outwards.
 g.save();g.scale(1,-1);
 const metal=grad(g,-18,-18,20,18,[[0,'#a89b7d'],[.4,'#75604c'],[.7,'#51453a'],[1,'#988064']]);
 path(g,c=>{c.moveTo(13,-15);c.quadraticCurveTo(24,-15,25,-9);c.quadraticCurveTo(20,-4,15,-3);c.lineTo(15,3);c.quadraticCurveTo(21,4,25,10);c.quadraticCurveTo(20,18,12,15);c.lineTo(9,8);c.lineTo(9,-8);c.closePath()},metal,'#392e26',1.3);
 path(g,c=>{c.moveTo(11,-13);c.quadraticCurveTo(2,-12,1,-5);c.quadraticCurveTo(-2,0,1,5);c.quadraticCurveTo(3,12,11,13);c.quadraticCurveTo(19,0,11,-13);c.closePath()},grad(g,0,-12,13,12,[[0,'#97846c'],[.5,'#615042'],[1,'#473a31']]),'#392e26',1.1);
 path(g,c=>{c.rect(-19,-4,27,8)},'#514238','#2b2521',1.2);
 for(let i=-17;i<7;i+=5)line(g,c=>{c.moveTo(i,-4);c.lineTo(i+3,4)},'#907355',1.2);
 const bow=c=>{c.moveTo(12,-13);c.bezierCurveTo(-5,-24,-25,-18,-23,-2)};
 line(g,bow,'#392e26',4.2);line(g,bow,'#948066',2.2);
 oval(g,-22,0,4.6,5.5,metal);
 for(const [xx,yy] of [[12,-11],[15,6],[21,10],[4,-6],[-12,-17],[-22,-1]])oval(g,xx,yy,1.6,.9,'#a75d39b0');
 g.restore();g.restore();
}
function skullShape(c){c.moveTo(-30,-18);c.bezierCurveTo(-40,-38,-32,-65,-10,-72);c.bezierCurveTo(16,-83,42,-65,44,-41);c.bezierCurveTo(46,-28,37,-17,30,-12);c.lineTo(27,4);c.quadraticCurveTo(14,14,0,10);c.lineTo(-16,3);c.lineTo(-20,-9);c.quadraticCurveTo(-31,-9,-30,-18);c.closePath()}
// Sparse weathered moss: deterministic clusters of olive pigment attached to the bone.
function skeletonMoss(g,x,y,rx,ry,seed){
 const rand=rng(seed);
 g.save();g.translate(x,y);
 for(let i=0;i<14;i++){
 const a=rand()*Math.PI*2,r=Math.sqrt(rand()),xx=Math.cos(a)*r*rx,yy=Math.sin(a)*r*ry;
 oval(g,xx,yy,1.7+rand()*2.3,1.1+rand()*1.6,['#4a5335','#657344','#53613a','#7a8050'][i%4]);
 }
 for(let i=0;i<23;i++){const a=rand()*Math.PI*2,r=Math.sqrt(rand());oval(g,Math.cos(a)*r*rx,Math.sin(a)*r*ry,.45+rand()*.65,.45+rand()*.75,['#a0a06a90','#859358a0','#38482b8c'][i%3])}
 g.restore();
}
function blueEyeFlame(g,x,y,time=0,offset=0){
 const t=time*.009+offset,tip=1.1*Math.sin(t*1.7),h=6.8+1.2*Math.sin(t)+.7*Math.sin(t*2.3);
 g.save();g.translate(x,y);
 oval(g,0,-1,9,9,rad(g,0,-1,0,0,-1,9,[[0,'#38c8ff58'],[.5,'#2788e632'],[1,'#2788e600']]));
 path(g,c=>{c.moveTo(-4.3,1);c.bezierCurveTo(-5.1,-1,-3.1,-3.4,-2.6,-4.1);c.quadraticCurveTo(-.8,-2.7,tip,-h);c.bezierCurveTo(2.3,-4.7,5,-2.4,4.2,1.3);c.bezierCurveTo(3.2,4.9,-3.4,4.6,-4.3,1);c.closePath()},grad(g,0,-h,0,4,[[0,'#376ed8'],[.38,'#29a4f0'],[.78,'#60d9ff'],[1,'#a4f3ff']]));
 path(g,c=>{c.moveTo(-1.9,1.3);c.quadraticCurveTo(-2.1,-.8,tip*.5,-3.8);c.quadraticCurveTo(3,-.4,2.2,1.6);c.quadraticCurveTo(0,4,-1.9,1.3);c.closePath()},'#d2faff');
 g.restore();
}
function drawSkull(g,x,y,tilt,time=0){
 g.save();g.translate(x,y);g.rotate(tilt);
 paintShell(g,skullShape,rad(g,-12,-58,2,4,-34,53,[[0,'#e9dbc0'],[.4,'#d4c5a9'],[.78,'#b7a58c'],[1,'#897969']]),327,[-40,-79,88,93]);
 g.save();g.beginPath();skullShape(g);g.clip();skeletonMoss(g,-21,-59,9,6,431);skeletonMoss(g,31,-49,6,4,203);g.restore();
 // Asymmetrical sockets and brow ridges, a slightly turned head.
 path(g,c=>{c.moveTo(-24,-33);c.quadraticCurveTo(-12,-42,0,-32);c.quadraticCurveTo(1,-21,-10,-18);c.quadraticCurveTo(-23,-17,-24,-33);c.closePath()},'#35302e','#746555',1.6);
 path(g,c=>{c.moveTo(12,-32);c.quadraticCurveTo(26,-43,35,-34);c.quadraticCurveTo(36,-21,24,-18);c.quadraticCurveTo(14,-18,12,-32);c.closePath()},'#302a28','#776857',1.6);
 line(g,c=>{c.moveTo(-26,-37);c.quadraticCurveTo(-12,-45,1,-34);c.moveTo(12,-35);c.quadraticCurveTo(26,-46,37,-37)},'#e3d2b6',2.6);
 blueEyeFlame(g,-10,-27,time,.3);blueEyeFlame(g,25,-27,time,1.9);
 path(g,c=>{c.moveTo(7,-26);c.lineTo(1,-10);c.quadraticCurveTo(8,-6,14,-11);c.closePath()},'#51443a');
 path(g,c=>{c.moveTo(-15,-6);c.quadraticCurveTo(7,-1,29,-7);c.lineTo(25,7);c.quadraticCurveTo(8,14,-11,6);c.closePath()},'#78695b','#52463b',1.2);
 for(let i=0;i<7;i++){const xx=-12+i*5.7,yy=Math.sin(i/6*Math.PI)*3-3;path(g,c=>{c.rect(xx,yy,4.5,6)},'#d8c8aa','#82715f',.6)}
 line(g,c=>{c.moveTo(-17,-57);c.lineTo(-8,-50);c.lineTo(-11,-43);c.moveTo(-8,-50);c.lineTo(1,-53)},'#8d7d6a',1.1);
 g.restore();
}
const point=(a,l,ang)=>[a[0]+l*Math.cos(ang),a[1]+l*Math.sin(ang)];
function skeletonPose(ms,now=0){
 const p={x:HOME,y:FLOOR,bob:0,lean:0,arm:.92,fore:-.55,sword:-.92,step:0,impact:0,slash:0,phase:'Đang đứng yên.'};
 if(ms===null){p.bob=idle?Math.sin(now*.0025)*2:0;return p}
 const t=clamp(ms,0,DURATION),end=520;
 if(t<200){const q=smooth(t/200);p.x=HOME-9*q;p.arm=lerp(.92,-2.15,q);p.fore=lerp(-.55,-2.65,q);p.sword=lerp(-.92,-2.4,q);p.lean=-.12*q;p.phase='Nâng kiếm lấy đà'}
 else if(t<420){const q=smooth((t-200)/220);p.x=lerp(HOME-9,end,q);p.arm=lerp(-2.15,-.85,q);p.fore=lerp(-2.65,-.95,q);p.sword=lerp(-2.4,-1.2,q);p.lean=lerp(-.12,.06,q);p.step=Math.sin(Math.PI*q);p.phase='Lao tới'}
 else if(t<560){const q=smooth((t-420)/140);p.x=end;p.arm=lerp(-.85,.3,q);p.fore=lerp(-.95,.15,q);p.sword=lerp(-1.2,.75,q);p.lean=lerp(.06,.18,q);p.impact=Math.sin(Math.PI*q);p.slash=Math.sin(Math.PI*q);p.phase='Chém kiếm'}
 else if(t<900){const q=smooth((t-560)/340);p.x=lerp(end,HOME,q);p.arm=lerp(.3,.92,q);p.fore=lerp(.15,-.55,q);p.sword=lerp(.75,-.92,q);p.lean=.18*(1-q);p.step=-Math.sin(Math.PI*q);p.phase='Lùi về vị trí'}
 else p.phase='Ổn định';
 return p
}
function drawSkeleton(g,x,y,scale=SKEL_SCALE,p={}){
 const arm=p.arm??.92,fore=p.fore??-.55,sword=p.sword??-.92,step=p.step||0,bob=p.bob||0,lean=p.lean||0;
 g.save();g.translate(x,y);g.scale(scale,scale);
 // Leg bones with fixed ground contacts and separate knee joints.
 for(const [side,off] of [[-1,-7],[1,7]]){
 const hip=[side*13,-109+bob],knee=[side*21+step*side*13,-57+bob*.45],ankle=[side*27+step*side*22,-8];
 bone(g,hip,knee,6.1);bone(g,knee,ankle,4.8);bone(g,[knee[0]+side*5,knee[1]+5],[ankle[0]+side*4,ankle[1]-2],2.3);
 oval(g,knee[0],knee[1],6,6,'#c0b098');if(side===-1)skeletonMoss(g,knee[0]-1,knee[1]-2,3.4,3.4,147);
 path(g,c=>{c.moveTo(ankle[0]-6,-8);c.quadraticCurveTo(ankle[0]+1,-12,ankle[0]+6,-7);c.lineTo(ankle[0]+17,-3);c.quadraticCurveTo(ankle[0]+22,2,ankle[0]+14,3);c.lineTo(ankle[0]-7,3);c.closePath()},'#c9b99d','#4e4339',1.6);
 for(let j=0;j<3;j++)line(g,c=>{c.moveTo(ankle[0]+7+j*3,-3);c.lineTo(ankle[0]+9+j*3,2)},'#887968',.8)
 }
 g.save();g.translate(0,-111+bob);g.rotate(lean);g.translate(0,111);
 const farShoulder=[-23,-177],farElbow=[-40,-145],farHand=[-30,-120];
 bone(g,farShoulder,farElbow,5.3);bone(g,farElbow,farHand,3.6);bone(g,[farElbow[0]-5,farElbow[1]+2],[farHand[0]-4,farHand[1]],2);oval(g,...farHand,6,7,'#cdbca1');
 // Vertebral column, rib cage, sternum and open pelvis.
 for(let i=0;i<10;i++){const yy=-184+i*7.1;path(g,c=>{c.moveTo(-6,yy-3);c.lineTo(7,yy-3);c.lineTo(9,yy);c.lineTo(5,yy+4);c.lineTo(-5,yy+4);c.lineTo(-9,yy);c.closePath()},grad(g,-9,0,9,0,[[0,'#9a8974'],[.45,'#ddcdb1'],[1,'#96836e']]),'#5f5043',.9)}
 for(let i=0;i<5;i++){const yy=-176+i*9.5,w=29-i*2;for(const side of [-1,1]){const rib=c=>{c.moveTo(0,yy-5);c.bezierCurveTo(side*w,yy-8,side*(w+6),yy+4,side*(w-4),yy+10);c.quadraticCurveTo(side*13,yy+13,side*5,yy+8)};line(g,rib,'#54473c',7);line(g,rib,'#c9b99e',4.7);line(g,c=>{c.moveTo(side*7,yy-5);c.quadraticCurveTo(side*w,yy-5,side*(w-1),yy+3)},'#e5d5b75d',1)}}
 bone(g,[0,-179],[4,-143],3.8);bone(g,[-24,-181],[1,-174],4);bone(g,[1,-174],[25,-179],4);skeletonMoss(g,-21,-180,4.5,2.3,918);
 const pelvis=c=>{c.moveTo(-24,-125);c.quadraticCurveTo(-31,-116,-22,-102);c.lineTo(-9,-94);c.quadraticCurveTo(0,-101,9,-94);c.lineTo(24,-103);c.quadraticCurveTo(31,-116,24,-125);c.quadraticCurveTo(13,-128,7,-119);c.lineTo(0,-113);c.lineTo(-7,-119);c.quadraticCurveTo(-15,-129,-24,-125);c.closePath()};
 paintShell(g,pelvis,grad(g,-22,-126,20,-95,[[0,'#dfcdb1'],[.45,'#c3b096'],[1,'#8a7765']]),811,[-31,-130,62,38]);oval(g,-12,-112,6,7,'#65574a');oval(g,12,-112,6,7,'#65574a');skeletonMoss(g,20,-122,4.6,2.4,693);
 bone(g,[1,-193],[2,-182],5);
 const shoulder=[25,-179],elbow=point(shoulder,36,arm),hand=point(elbow,34,fore);
 bone(g,shoulder,elbow,5.8);bone(g,elbow,hand,3.9);bone(g,[elbow[0]-4,elbow[1]],[hand[0]-4,hand[1]],2.4);oval(g,elbow[0],elbow[1],5.5,5.5,'#c9b79c');
 skeletonSword(g,hand[0],hand[1],sword);
 // Fingers rendered over the grip; hand and sword always share a pivot.
 g.save();g.translate(...hand);g.rotate(sword);oval(g,0,0,7,8,'#bbaa90');for(let j=0;j<4;j++){const yy=-5+j*3.4;line(g,c=>{c.moveTo(-5,yy);c.quadraticCurveTo(0,yy+1,5,yy)},'#e0cdb0',2.5)}g.restore();
 drawSkull(g,3,-194,lean*.2,p.eyeTime||0);g.restore();g.restore();
}
function skeletonSlash(g,p){if(!p.slash)return;g.save();g.translate(p.x+56,p.y-147);g.globalAlpha=p.slash*.6;path(g,c=>{c.moveTo(-8,-100);c.bezierCurveTo(115,-125,180,-24,103,72);c.bezierCurveTo(160,-27,80,-96,-8,-100);c.closePath()},'#e0d6b3');g.restore()}


function pose(ms){if(ms===null)return {x:HOME,y:FLOOR,sx:1,sy:1,rot:0,face:0,impact:0,phase:'Đang đứng yên.'};const t=clamp(ms,0,DURATION);let x=HOME,y=FLOOR,sx=1,sy=1,rot=0,impact=0,phase='Nén thân lấy đà';
 if(t<180){let q=smooth(t/180);sx=lerp(1,1.14,q);sy=lerp(1,.68,q);x=HOME-12*q;rot=-.035*q}
 else if(t<430){let q=(t-180)/250;phase='Bật lao tới';x=lerp(HOME-12,HIT,smooth(q));y=FLOOR-95*Math.sin(Math.PI*q);sx=lerp(1.14,1.03,q)+.13*Math.sin(Math.PI*q);sy=lerp(.68,1,q)+.34*Math.sin(Math.PI*q);rot=.10*Math.sin(Math.PI*q)}
 else if(t<520){let q=(t-430)/90;phase='Va chạm';x=HIT+6*Math.sin(Math.PI*q);sx=1+.22*Math.sin(Math.PI*q);sy=1-.28*Math.sin(Math.PI*q);impact=Math.max(0,1-q)}
 else if(t<870){let q=(t-520)/350;phase='Bật trở về';x=lerp(HIT,HOME,smooth(q));y=FLOOR-66*Math.sin(Math.PI*q);sx=1+.10*Math.sin(Math.PI*q);sy=1+.14*Math.sin(Math.PI*q);rot=-.06*Math.sin(Math.PI*q)}
 else{let q=(t-870)/130;phase='Ổn định';let b=Math.sin(Math.PI*q)*(1-q);sx=1+.08*b;sy=1-.15*b}
 return {x,y,sx,sy,rot,face:t<520?1:0,impact,phase}
}

return {portrait(g,id){g.save();if(id==='skeleton'){g.translate(46,66);g.scale(.85,.85);drawSkull(g,0,0,0,0)}else if(id==='spider'){g.translate(28,117);g.scale(.74,.74);drawSpider(g,0,0,1,{bob:0,bite:0})}else{g.translate(48,77);drawSlime(g,0,0,.37,.37,0,0)}g.restore()},draw(g,id,ms,now){
 const m=ms===null?null:ms<=570?ms*480/570:480+(ms-570)*520/430;
 const p=id==='skeleton'?skeletonPose(m,now):id==='spider'?spiderPose(m,now):pose(m);
 const y=p.y-FLOOR;
 if(id==='skeleton')drawSkeleton(g,0,y,SKEL_SCALE,{...p,eyeTime:now});
 else if(id==='spider')drawSpider(g,0,y,SPIDER_SCALE,p);
 else{if(m===null){const q=Math.sin(now/1000*2.05);p.sx=1+.018*q;p.sy=1-.028*q}drawSlime(g,0,y,p.sx*SLIME_SCALE,p.sy*SLIME_SCALE,p.rot,p.face)}
}};
})();