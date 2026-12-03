'use strict';
// Original procedural Canvas 2D art. Local laboratory only. No raster assets.
const AbyssSkeleton=(()=>{
 const TAU=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 const rand=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function path(g,fn,fill,stroke,w=1){g.beginPath();fn(g);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke()}}
 function poly(g,pts,fill,stroke,w=1){path(g,c=>{c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath()},fill,stroke,w)}
 function ellipse(g,x,y,rx,ry,fill,stroke,w=1){path(g,c=>c.ellipse(x,y,rx,ry,0,0,TAU),fill,stroke,w)}
 function linear(g,x,y,X,Y,stops){const r=g.createLinearGradient(x,y,X,Y);for(const [p,c] of stops)r.addColorStop(p,c);return r}
 function radial(g,x,y,r,stops){const a=g.createRadialGradient(x,y,0,x,y,r);for(const [p,c] of stops)a.addColorStop(p,c);return a}
 const boneFill=(g,x,y,X,Y)=>linear(g,x,y,X,Y,[[0,'#eadcc0'],[.23,'#c9b99c'],[.5,'#aa987d'],[.78,'#746b58'],[1,'#45483d']]);
 const dark='#302d28',green='#8fe8a0';
 function crack(g,x,y,k=1,rot=0){g.save();g.translate(x,y);g.rotate(rot);g.scale(k,k);path(g,c=>{c.moveTo(0,-10);c.lineTo(-2,-3);c.lineTo(4,2);c.lineTo(1,11);c.moveTo(4,2);c.lineTo(10,5)},null,'#5b5045',1.5);path(g,c=>{c.moveTo(-3,-3);c.lineTo(2,2);c.lineTo(-1,10)},null,'#e0cfab77',.7);g.restore()}
 function grain(g,shape,box,seed,count=100){g.save();g.beginPath();shape(g);g.clip();const r=rand(seed);for(let i=0;i<count;i++){const x=box[0]+r()*box[2],y=box[1]+r()*box[3],s=.35+r()*1.7;ellipse(g,x,y,s,s*.55,i%2?'#211e1b24':'#e8dcb928')}g.restore()}
 function bone(g,a,b,w,seed=4){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<1)return;g.save();g.translate(...a);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2);
 const shape=c=>{c.moveTo(-w*.69,8);c.bezierCurveTo(-w*1.3,3,-w*1.3,-w*.52,-w*.35,-w*.43);c.quadraticCurveTo(0,-w*.18,w*.39,-w*.44);c.bezierCurveTo(w*1.3,-w*.5,w*1.3,3,w*.66,8);c.bezierCurveTo(w*.29,d*.28,w*.35,d*.68,w*.72,d-7);c.bezierCurveTo(w*1.24,d-3,w*1.31,d+w*.47,w*.35,d+w*.46);c.quadraticCurveTo(0,d+w*.19,-w*.36,d+w*.46);c.bezierCurveTo(-w*1.3,d+w*.49,-w*1.24,d-3,-w*.72,d-7);c.bezierCurveTo(-w*.4,d*.68,-w*.35,d*.28,-w*.69,8);c.closePath()};
 path(g,shape,boneFill(g,-w,0,w,0),dark,2.5);grain(g,shape,[-w*1.2,-w*.5,2.4*w,d+w],seed,65);
 path(g,c=>{c.moveTo(-w*.32,12);c.bezierCurveTo(-w*.15,d*.3,-w*.26,d*.7,-w*.31,d-10)},null,'#e6d9b77d',Math.max(1,w*.14));
 crack(g,w*.16,d*.3,w*.035,.3);crack(g,-w*.17,d*.75,w*.028,-.55);g.restore()}
 function joint(g,x,y,w){ellipse(g,x,y,w,w*.86,boneFill(g,x-w,y-w,x+w,y+w),dark,2);path(g,c=>{c.moveTo(x-w*.7,y-3);c.quadraticCurveTo(x,y-w*.6,x+w*.62,y-4)},null,'#dbccb099',2)}
 function rib(g,fn,w){path(g,fn,null,'#282c25',w+5);path(g,fn,null,'#7b705e',w);g.save();g.translate(0,-2);path(g,fn,null,'#cbb99b',w*.72);g.translate(0,-2);path(g,fn,null,'#e0d0ae75',w*.23);g.restore()}
 function skull(g,x,y,t,jaw=0){g.save();g.translate(x,y);
 const dome=c=>{c.moveTo(-63,-3);c.bezierCurveTo(-79,-37,-69,-86,-41,-104);c.bezierCurveTo(-18,-122,22,-119,43,-101);c.bezierCurveTo(72,-80,78,-37,63,-3);c.lineTo(58,15);c.lineTo(37,26);c.lineTo(28,44);c.lineTo(-28,44);c.lineTo(-37,26);c.lineTo(-59,15);c.closePath()};
 path(g,dome,radial(g,-25,-74,125,[[0,'#eaddc1'],[.42,'#c6b79b'],[.76,'#9a8b70'],[1,'#5c6553']]),dark,3.4);grain(g,dome,[-77,-120,154,170],138,300);
 for(const s of [-1,1]){g.save();g.scale(s,1);poly(g,[[10,-36],[27,-49],[54,-43],[62,-22],[49,-11],[24,-9],[12,-20]],'#26332b','#6b6555',2.5);
 path(g,c=>{c.moveTo(9,-41);c.quadraticCurveTo(24,-59,53,-50);c.lineTo(64,-41)},null,'#e5d5b6',4.2);
 ellipse(g,35,-28,23,21,radial(g,35,-28,25,[[0,'#a2ff9b90'],[.3,'#52f88370'],[1,'#26f76c00']]));
 const flicker=6*Math.sin(t*.005+s);path(g,c=>{c.moveTo(25,-24);c.bezierCurveTo(20,-38,36,-32,34,-49-flicker);c.bezierCurveTo(40,-35,50,-33,45,-21);c.quadraticCurveTo(35,-11,25,-24)},linear(g,30,-53,35,-16,[[0,'#62de8b00'],[.38,'#4be883'],[.8,'#a3ffa6'],[1,'#dcffe0']]));
 ellipse(g,35,-25,5.7,5.4,'#e2ffcc');g.restore()}
 poly(g,[[-3,-22],[-14,5],[-7,10],[0,4],[7,10],[14,5],[3,-22]],'#292d27','#8a8068',1.5);
 path(g,c=>{c.moveTo(-37,25);c.quadraticCurveTo(0,38,37,25);c.lineTo(33,49+jaw);c.quadraticCurveTo(0,76+jaw,-33,49+jaw);c.closePath()},'#222d25','#585547',3);
 const lower=c=>{c.moveTo(-54,12);c.lineTo(-43,47+jaw);c.quadraticCurveTo(-31,77+jaw,0,79+jaw);c.quadraticCurveTo(31,77+jaw,43,47+jaw);c.lineTo(54,12);c.lineTo(46,9);c.lineTo(35,43+jaw);c.quadraticCurveTo(0,63+jaw,-35,43+jaw);c.lineTo(-46,9);c.closePath()};
 path(g,lower,boneFill(g,-48,30,35,75+jaw),dark,2.8);
 for(let i=0;i<9;i++){const X=-33+i*7.4,Y=29+6*Math.sin(Math.PI*i/8);poly(g,[[X,Y],[X+6,Y],[X+5.5,Y+12],[X+2,Y+14],[X,Y+10]],'#dfcfac','#837661',.9);const L=49+jaw+5*Math.sin(Math.PI*i/8);poly(g,[[X,L],[X+6,L],[X+5,L-8],[X+1,L-10]],'#cbbb9e','#81735d',.9)}
 crack(g,-30,-80,1.25,.5);crack(g,12,-100,1.8,-.35);crack(g,51,-5,.9,-.8);crack(g,-45,8,.65,.5);g.restore()}
 // Tattered burgundy shroud: torn silhouettes, real transparent holes and frayed edges.
 function shroud(g,x,y,s,t,seed){g.save();g.translate(x,y);g.scale(s,1);const sway=Math.sin(t*.003+seed)*5;
 const outline=c=>{c.moveTo(-31,-25);c.bezierCurveTo(-8,-39,24,-34,45,-19);c.bezierCurveTo(46,20,22,47,31,76);c.lineTo(22,103);c.lineTo(35+sway,158);c.lineTo(17+sway,145);c.lineTo(10,187);c.lineTo(-1+sway,128);c.lineTo(-18,161);c.lineTo(-23,96);c.lineTo(-39,125);c.lineTo(-32,69);c.lineTo(-51,86);c.lineTo(-38,26);c.closePath()};
 g.beginPath();outline(g);g.moveTo(-13,43);g.bezierCurveTo(-7,31,6,36,3,54);g.lineTo(-9,68);g.closePath();g.moveTo(12,99);g.lineTo(22,110);g.lineTo(15,130);g.lineTo(8,114);g.closePath();g.moveTo(-27,85);g.lineTo(-17,78);g.lineTo(-19,98);g.closePath();g.fillStyle=linear(g,-45,-10,42,104,[[0,'#7c5355'],[.22,'#604044'],[.54,'#472f35'],[.85,'#38292d'],[1,'#271e23']]);g.fill('evenodd');g.strokeStyle='#272322';g.lineWidth=2.5;g.stroke();
 g.save();g.clip('evenodd');const r=rand(seed);for(let i=0;i<150;i++){const xx=-50+r()*100,yy=-35+r()*224;path(g,c=>{c.moveTo(xx,yy);c.lineTo(xx-1+r()*2,yy+3+r()*8)},null,i%2?'#bc858130':'#21181f44',.7+r()*.7)}
 for(const [a,b] of [[-25,-17],[-11,-6],[8,3],[27,15]])path(g,c=>{c.moveTo(a,-23);c.bezierCurveTo(a+12,11,b-12,65,b+sway,143)},null,'#ae7b714a',2.3);g.restore();
 for(let i=0;i<9;i++){const xx=-34+i*7;path(g,c=>{c.moveTo(xx,65+i%3*17);c.quadraticCurveTo(xx-5,86+i%3*17,xx-2+sway,98+i%3*17)},null,'#46313a99',1)}g.restore()}
 function wrap(g,a,b,t,s){const x=mix(a[0],b[0],.56),y=mix(a[1],b[1],.56);g.save();g.translate(x,y);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2);poly(g,[[-21,-13],[21,-9],[18,2],[-20,8],[-23,17],[21,14],[22,-4],[-22,1]],linear(g,-22,0,22,0,[[0,'#715052'],[.55,'#4d343a'],[1,'#2d2528']]),'#2b2225',2);path(g,c=>{c.moveTo(s*18,7);c.quadraticCurveTo(s*31,25,s*18,43);c.lineTo(s*(29+Math.sin(t*.004)*3),62);c.lineTo(s*5,49);c.lineTo(s*7,19);c.closePath()},'#493139','#2b2225',1.5);g.restore()}
 function hand(g,x,y,s,spread=0){g.save();g.translate(x,y);g.scale(s,1);
 ellipse(g,0,6,61,14,'#1119159c');const palm=[[-30,-17],[-17,-28],[11,-29],[32,-12],[38,9],[17,24],[-17,23],[-39,4]];poly(g,palm,boneFill(g,-35,-25,32,30),dark,2.6);
 const tips=[[-56,36],[-26,53],[5,59],[34,50],[55,29]];const roots=[[-29,1],[-18,12],[0,16],[19,11],[32,0]];
 for(let i=0;i<5;i++){const a=roots[i],z=[tips[i][0]*(1+spread*.13),tips[i][1]],m=[mix(a[0],z[0],.56),mix(a[1],z[1],.56)-7];bone(g,a,m,i===0?8:9,40+i);joint(g,...m,7);bone(g,m,z,i===0?6:6.8,50+i);poly(g,[[z[0]-5,z[1]-4],[z[0]+5,z[1]-4],[z[0]+2,z[1]+7],[z[0]-3,z[1]+5]],'#b3a28a','#4f473d',1.2)}
 crack(g,-5,-12,.9,.4);g.restore()}
 function pit(g,t){ellipse(g,450,432,322,93,'#252c26','#3c4940',3);ellipse(g,450,431,304,83,radial(g,450,437,307,[[0,'#0b1211'],[.65,'#0b1815'],[.91,'#1d5136'],[1,'#6ba67a']]),'#35583f',3);g.save();g.beginPath();g.ellipse(450,431,304,83,0,0,TAU);g.clip();
 for(let i=0;i<13;i++){const x=166+i*47,y=400+Math.sin(i*2.4)*20;path(g,c=>{c.moveTo(x,y-20);c.lineTo(x+10,y+38);c.lineTo(x+26,y+58);c.lineTo(x+19,y-8)},null,i%2?'#31553b':'#243e31',4)}
 for(let i=0;i<5;i++){g.save();g.translate(450,438);g.scale(1,.25);g.rotate(t*.00035+i*.8);path(g,c=>{c.arc(0,0,110+i*36,i*.6,i*.6+2.3)},null,'#4cd97445',7);g.restore()}g.restore();
 const r=rand(107);for(let i=0;i<23;i++){const a=Math.PI*.08+r()*Math.PI*.88,x=450+Math.cos(a)*308,y=432+Math.sin(a)*83;poly(g,[[x-11,y-3],[x-3,y-11-r()*8],[x+9,y-8],[x+18,y+4],[x+2,y+8]],i%2?'#4e5547':'#3e483e','#29352c',1.5)}
 }
 function fog(g,t,front){for(let i=0;i<12;i++){const x=180+i*49+12*Math.sin(t*.001+i*3),y=front?459+Math.sin(i*1.6)*17:407+Math.sin(i*1.5)*13;const rx=28+14*Math.sin(i*2+1)**2,ry=front?62:84;g.save();g.translate(x,y);g.scale(1,ry/rx);ellipse(g,0,0,rx,rx,radial(g,0,0,rx,[[0,front?'#3bb96065':'#35ce6850'],[.5,'#227c4d35'],[1,'#14372500']]));g.restore()}
 if(front){for(let i=0;i<5;i++){const x=237+i*106,sw=15*Math.sin(t*.002+i);path(g,c=>{c.moveTo(x-24,469);c.bezierCurveTo(x+32,447,x-38,419,x+sw,384);c.bezierCurveTo(x-10,427,x+48,445,x+9,473);c.closePath()},linear(g,x,385,x,475,[[0,'#5cde7800'],[.45,'#3eda7334'],[1,'#4aea7a75']]))}}
 }
 const SKILL_COST=6,MAX_ENERGY=6,START_ENERGY=2;
 function chooseAction(energy){return energy>=SKILL_COST?'skill':'attack'}
 function duration(kind){return kind==='skill'?1500:1000}
 function contact(kind){return kind==='skill'?900:620}
 function pose(ms,now,idle,kind='attack',side=-1){const p={bob:idle?Math.sin(now*.002)*3:0,lift:0,raise:0,slam:0,shock:0,kind,side,jaw:idle?Math.sin(now*.0024)*2+2:2,phase:'Đang chống tay bên vực sâu.'};if(ms===null)return p;
 const total=duration(kind),hit=contact(kind),wind=kind==='skill'?650:420,dual=kind==='skill',t=clamp(ms/total)*total;
 if(t<wind){const q=smooth(t/wind);p.raise=q;p.lift=(dual?150:0)*q;p.bob=-(dual?21:8)*q;p.jaw=(dual?18:8)*q;p.phase=dual?'Kỹ năng · Tích tụ ma lực, nâng hai tay':'Đánh thường · Giơ một tay lên trời'}
 else if(t<hit){const q=smooth((t-wind)/(hit-wind));p.raise=1-q;p.lift=(dual?150:0)*(1-q);p.bob=mix(dual?-21:-8,dual?25:9,q);p.jaw=dual?18:8;p.phase=dual?'Kỹ năng · Hai tay giáng xuống!':'Đánh thường · Đập một tay xuống đất'}
 else{const q=clamp((t-hit)/(total-hit));p.bob=(dual?25:9)*(1-smooth(q));p.jaw=(dual?18:8)*(1-q);p.shock=1-q;p.slam=1-q;p.phase=dual?'Địa chấn · Bùng nổ hắc khí':'Va chạm · Trở về thế chống tay'}return p}
 function armPose(s,p){const bob=p.bob||0,dual=p.kind==='skill',raise=p.raise||0,up=dual||s===p.side?raise:0,shoulder=[450+s*166,183+bob];
 const elbow=dual?[450+s*(323+22*up),310+bob-118*up]:[450+s*(323+20*Math.sin(Math.PI*up)),310+bob-185*up];
 const wrist=dual?[450+s*278,460-150*up]:[450+s*(278-32*up),460-385*up];
 return {shoulder,elbow,wrist,up,angle:dual?0:s*Math.PI*up}}
 function draw(g,t=0,p={},thumb=false){const bob=p.bob||0;g.save();
 // Pit and backlight sit behind the torso. The floor stays fixed as the upper body moves.
 ellipse(g,450,380,360,178,radial(g,450,405,330,[[0,'#408c4e42'],[1,'#19362400']]));pit(g,t);fog(g,t,false);
 for(const s of [-1,1]){const {shoulder:a,elbow:el,wrist:wr}=armPose(s,p);bone(g,a,el,22,75+s);joint(g,...el,24);const dx=wr[0]-el[0],dy=wr[1]-el[1],d=Math.max(1,Math.hypot(dx,dy)),nx=-dy/d,ny=dx/d;bone(g,[el[0]+nx*9,el[1]+ny*9],[wr[0]+nx*10,wr[1]+ny*10],15,91+s);bone(g,[el[0]-nx*12,el[1]-ny*12],[wr[0]-nx*12,wr[1]-ny*12],10,98+s);wrap(g,el,wr,t,s);joint(g,...wr,18)}
 // Huge exposed rib cage and segmented spine. All lower anatomy is below the portal.
 g.save();g.beginPath();g.rect(180,55,540,400);g.clip();g.translate(450,0+bob);
 path(g,c=>{c.moveTo(-151,205);c.bezierCurveTo(-177,258,-151,384,-56,439);c.quadraticCurveTo(0,468,56,439);c.bezierCurveTo(151,384,177,258,151,205);c.quadraticCurveTo(0,160,-151,205)},radial(g,0,330,158,[[0,'#173c29'],[.7,'#222c23'],[1,'#17251d00']]));
 for(let i=0;i<12;i++){const y=181+i*23;poly(g,[[-18,y-8],[16,y-8],[23,y+1],[16,y+13],[-15,y+13],[-22,y+1]],boneFill(g,-23,y-8,23,y+13),dark,2)}
 for(let i=0;i<7;i++){const y=210+i*30,w=155-i*9;for(const s of [-1,1]){const fn=c=>{c.moveTo(s*17,y-13);c.bezierCurveTo(s*w*.6,y-31,s*w,y-20,s*w,y+6);c.bezierCurveTo(s*w,y+34,s*w*.54,y+43,s*22,y+31)};rib(g,fn,17-i*.8);crack(g,s*w*.74,y+28,.65,s*.7)}}
 const stern=c=>{c.moveTo(-19,203);c.lineTo(20,203);c.lineTo(25,233);c.lineTo(13,273);c.lineTo(17,316);c.lineTo(8,360);c.lineTo(0,386);c.lineTo(-12,355);c.lineTo(-19,314);c.lineTo(-15,270);c.lineTo(-25,232);c.closePath()};path(g,stern,boneFill(g,-27,204,25,385),dark,2.8);crack(g,1,281,1.1,.2);
 for(const s of [-1,1]){bone(g,[s*21,208],[s*157,175],15,17+s);const shoulder=c=>{c.moveTo(s*111,178);c.quadraticCurveTo(s*112,141,s*149,135);c.lineTo(s*181,151);c.lineTo(s*203,186);c.lineTo(s*178,202);c.lineTo(s*149,198);c.lineTo(s*132,222);c.lineTo(s*115,207);c.closePath()};path(g,shoulder,boneFill(g,-180,140,180,235),dark,3);crack(g,s*154,161,1.6,s*.35)}
 bone(g,[0,166],[0,202],14,80);g.restore();
 // Cape over shoulder sockets, hanging down across ribs, like the supplied reference.
 shroud(g,310,178+bob,-1,t,13);shroud(g,590,178+bob,1,t,29);skull(g,450,145+bob,t,p.jaw||0);
 fog(g,t,true);
 // Dark foreground lip occludes all of the submerged lower body; hands rest outside it.
 const lip=c=>{c.moveTo(157,468);c.bezierCurveTo(234,508,331,521,450,521);c.bezierCurveTo(569,521,666,508,743,468);c.lineTo(720,488);c.bezierCurveTo(600,551,300,551,180,488);c.closePath()};path(g,lip,linear(g,450,470,450,550,[[0,'#4d584b'],[1,'#363e34']]),'#30372e',2);
 for(const s of [-1,1]){const {wrist:[x,y],up,angle}=armPose(s,p);if(up>0)ellipse(g,450+s*278,490,53,11,'#18211970');g.save();g.translate(x,y);g.rotate(angle);hand(g,0,0,s,(p.kind==='skill'||s===p.side)?p.slam||0:0);g.restore()}
 if(p.kind==='skill'&&p.raise){const power=p.raise;g.save();g.globalAlpha=power*.85;for(const s of [-1,1]){const {wrist:[x,y]}=armPose(s,p);ellipse(g,x,y+5,72,72,radial(g,x,y,76,[[0,'#8cffa190'],[.55,'#4ce17b45'],[1,'#37c46400']]));for(let i=0;i<3;i++)path(g,c=>{c.moveTo(x-27+i*24,y+30);c.bezierCurveTo(x-55+i*30,y-10,x+37-i*20,y-35,x-15+i*13,y-63)},null,'#baffaf80',3)}g.restore()}
 if(p.shock){const q=1-p.shock,dual=p.kind==='skill',sides=dual?[-1,1]:[p.side||-1];g.save();g.globalAlpha=p.shock;
 if(dual){g.fillStyle=radial(g,450,480,340,[[0,'#9bff9c64'],[.48,'#4ae87938'],[1,'#47dd7100']]);g.fillRect(0,250,900,350);for(let j=0;j<3;j++){const r=50+q*365-j*24;if(r>0)path(g,c=>c.ellipse(450,495,r,Math.max(3,r*.21),0,0,TAU),null,j===0?'#c3ffbd':'#4de67e',j===0?5:3)}}
 for(const s of sides){const x=450+s*278,y=506;const radius=dual?180:90;ellipse(g,x,y,Math.max(12,35+q*radius),Math.max(5,12+q*radius*.26),radial(g,x,y,35+q*radius,[[0,'#cbffbca0'],[.38,'#64e88660'],[1,'#22b65300']]));for(let j=0;j<(dual?3:1);j++){const r=23+radius*q-j*17;if(r>0)path(g,c=>c.ellipse(x,y,r,Math.max(3,r*.27),0,0,TAU),null,dual?(j?'#5bdc83':'#d5ffbd'):'#a2d9a1',dual?5-j:2.5)}
 const count=dual?24:8;for(let i=0;i<count;i++){const angle=i*TAU/count,dist=22+q*(dual?150:65),xx=x+Math.cos(angle)*dist,yy=y+Math.sin(angle)*dist*.34-(dual?75:26)*Math.sin(Math.PI*q);const len=(dual?17:7)*(1-q)+2;path(g,c=>{c.moveTo(xx,yy);c.lineTo(xx+Math.cos(angle)*len,yy+Math.sin(angle)*len*.6-5)},null,i%2?'#afffa7':'#a49c79',dual?3:1.7);if(dual&&i%3===0)poly(g,[[xx-4,yy-3],[xx+5,yy-7],[xx+7,yy+3],[xx-3,yy+5]],'#8b9e77','#324535',1)}
 for(let i=0;i<(dual?9:4);i++){const angle=i*TAU/(dual?9:4),d=20+q*(dual?130:60),xx=x+Math.cos(angle)*d,yy=y+Math.sin(angle)*d*.3;path(g,c=>{c.moveTo(x,y);c.lineTo(mix(x,xx,.45)+6,mix(y,yy,.45)-4);c.lineTo(xx,yy)},null,dual?'#83eb89':'#8fa285',dual?2.4:1.3)}
 }g.restore()}
 // Sparse drifting embers, seeded so they never flicker randomly frame to frame.
 for(let i=0;i<24;i++){const x=174+(i*83)%552+10*Math.sin(t*.0013+i),y=477-((t*.022+i*29)%130);ellipse(g,x,y,1.3+(i%3)*.65,2.3,radial(g,x,y,5,[[0,'#afffbdcc'],[1,'#5bec8100']]))}g.restore()}
 function thumbnail(g){g.save();g.scale(152/900,110/600);draw(g,0,{jaw:2},true);g.restore()}
 return {draw,pose,thumbnail,armPose,chooseAction,duration,contact,SKILL_COST,MAX_ENERGY,START_ENERGY,portrait(g){g.save();g.translate(48,57);g.scale(.45,.45);skull(g,0,0,0,2);g.restore()}};
})();