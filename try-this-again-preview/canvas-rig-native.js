// Shared anatomical anchors. Keep all part proportions and gear scales isotropic.
function canvasRigSpec(id){
 const unit=.91,center=160,ground=314;
 const shoulder={human:48.5,elf:45,dwarf:52,orc:55,demon:48.5,dragon:51}[id]??48.5;
 const hip={human:20,elf:19,dwarf:23,orc:24,demon:20,dragon:22}[id]??20;
 const pos=(x,y)=>[center+x*unit,ground+y*unit];
 const arms={};for(const [side,sign] of [['L',-1],['R',1]]){
 const a=-sign*.19,b=sign*.12,S=pos(sign*shoulder,-154),E=[S[0]-32*unit*Math.sin(a),S[1]+32*unit*Math.cos(a)],H=[E[0]-28*unit*Math.sin(a+b),E[1]+28*unit*Math.cos(a+b)];
 arms[side]={S,E,H,a,b};
 }
 return {unit,center,ground,head:pos(0,-202),neck:pos(0,-175),body:pos(0,-126),hips:{L:pos(-hip,-70),R:pos(hip,-70)},arms,displayScale:{human:1,elf:1.045,dwarf:.80,orc:1.16,demon:1.015,dragon:1.07}[id]??1};
}
// Try This Again Canvas race rig — derived from approved Human 001.12, mapped to legacy armor/weapon pivots.
function buildCanvasRace(d){
 const id=d.id,p=({"human":{"skin":["#f1cf9d","#dfb17e","#c58c61","#a86f50"],"face":["#dcc19b","#c9a17b","#b18462","#8d624e"],"ear":["#d3ae88","#b58a67","#8f634e"],"hair":["#84705a","#624f40","#48392f","#302823"],"cloth":["#a6ad86","#879877","#6b8067","#4b5f4e"]},"elf":{"skin":["#f0dab5","#ddbc97","#b99176","#87664f"],"face":["#e5ccaa","#cfad8c","#ab896e","#82674f"],"ear":["#e0c8a4","#c5a381","#8c6f58"],"hair":["#e4d6b1","#c0ad87","#a29170","#716650"],"cloth":["#9ca994","#788f78","#586f5e","#3e5144"]},"dwarf":{"skin":["#d7a575","#bc875f","#9d674b","#774a37"],"face":["#d0a17a","#b98562","#9f6c50","#784c3c"],"ear":["#c5946d","#aa7655","#80513d"],"hair":["#b17a4f","#8a5738","#613d2d","#382a25"],"cloth":["#b39a75","#967a58","#765b43","#503d30"]},"orc":{"skin":["#a0b17c","#82985d","#637b48","#435638"],"face":["#a1ad7b","#80945c","#607847","#45573b"],"ear":["#95a773","#788d55","#4c613c"],"hair":["#625b45","#4d4937","#37362b","#25251f"],"cloth":["#a39976","#8a7b5d","#6b6048","#4c4536"]},"demon":{"skin":["#bc9ac0","#9b75ab","#7d598d","#583d6a"],"face":["#b699be","#9b7ca9","#795f89","#594264"],"ear":["#b394bf","#9475a1","#674c78"],"hair":["#625565","#4b3c50","#372c3c","#27232d"],"cloth":["#ad919b","#8c6c82","#6b5168","#473b50"]},"dragon":{"skin":["#eed7ab","#d1b58b","#b5966c","#8d704f"],"face":["#e0c9a2","#c6ab84","#a88b63","#816649"],"ear":["#d2b78f","#bda179","#927553"],"hair":["#bba879","#a38d63","#7b6c4e","#514b3b"],"cloth":["#a8aca0","#81958b","#64766f","#485a55"]}})[id];if(!p)throw Error('Unknown race '+id);
const ink='#382e28',clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function rand(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function grad(g,x,y,X,Y,stops){const z=g.createLinearGradient(x,y,X,Y);stops.forEach(([a,c])=>z.addColorStop(a,c));return z}
function radial(g,x,y,r,X,Y,R,stops){const z=g.createRadialGradient(x,y,r,X,Y,R);stops.forEach(([a,c])=>z.addColorStop(a,c));return z}
function shape(g,d,fill,stroke=ink,w=2.4){const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.lineJoin='round';g.lineCap='round';g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}return p}
function line(g,d,color=ink,w=1.5){shape(g,d,null,color,w)}
function oval(g,x,y,rx,ry,fill,stroke=null,w=1){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}}
function wash(g,d,fill,box,seed,w=2.4){const p=shape(g,d,fill,null);g.save();g.clip(p);const r=rand(seed);for(let i=0,n=Math.round(box[2]*box[3]*.33);i<n;i++){const x=box[0]+r()*box[2],y=box[1]+r()*box[3],v=.12+r()*.7;oval(g,x,y,v,v*.72,i%3?'#32271d14':'#fff1c71b')}g.restore();shape(g,d,null,ink,w)}
const skin=(g,x,y,X,Y)=>grad(g,x,y,X,Y,[[0,p.skin[0]],[.38,p.skin[1]],[.74,p.skin[2]],[1,p.skin[3]]]);
const cloth=(g,x,y,X,Y)=>grad(g,x,y,X,Y,[[0,p.cloth[0]],[.3,p.cloth[1]],[.65,p.cloth[2]],[1,p.cloth[3]]]);
const leather=(g,x,y,X,Y)=>grad(g,x,y,X,Y,[[0,'#a17b50'],[.45,'#79563c'],[1,'#49392d']]);
// Paint each part once at double resolution, preserving pivot coordinates.
const CACHE=2,L=360,OR=180;
function layer(draw){const c=document.createElement('canvas');c.width=c.height=L*CACHE;const q=c.getContext('2d');q.scale(CACHE,CACHE);q.translate(OR,OR);draw(q);return c}
function part(g,c,x=0,y=0,a=0,mirror=1){g.save();g.translate(x,y);g.rotate(a);g.scale(mirror,1);g.drawImage(c,-OR,-OR,L,L);g.restore()}

const parts={};
parts.head=layer(g=>{
 // Weathered mercenary: same chibi head envelope and neck connection, adult facial anatomy.
 // Close-cropped silhouette; ears hug the temples instead of flaring outward.
 const hairBack='M -52 -27 L -58 -43 L -59 -72 Q -54 -96 -30 -107 L -4 -111 Q 27 -112 47 -96 L 58 -77 L 59 -48 L 53 -26 L 44 -21 L -44 -21 Z';
 wash(g,hairBack,grad(g,-59,-108,59,-20,[[0,p.hair[1]],[.4,p.hair[2]],[1,p.hair[3]]]),[-61,-114,123,96],72,2.7);
 if(id==='elf'||id==='demon'){
 for(const side of [-1,1]){g.save();g.scale(side,1);const e=id==='elf'?'M 49 -33 Q 68 -41 96 -55 Q 90 -33 76 -15 Q 62 -5 51 -10 Z':'M 49 -32 L 78 -42 Q 76 -25 66 -14 Q 58 -7 51 -10 Z';wash(g,e,skin(g,52,-42,90,-8),[48,-56,50,52],82,2);line(g,id==='elf'?'M 56 -25 Q 73 -34 86 -45 Q 75 -21 61 -17':'M 54 -23 L 70 -34 L 61 -17','#503b3870',1.6);g.restore()}
 }else if(id!=='dragon'){ for(const side of [-1,1]){g.save();g.scale(side,1);
 wash(g,'M 49 -30 Q 57 -35 62 -30 Q 66 -24 63 -17 Q 60 -8 54 -8 L 50 -13 Z',grad(g,50,-32,64,-8,[[0,p.ear[0]],[.5,p.ear[1]],[1,p.ear[2]]]),[48,-35,19,29],82,1.9);
 line(g,'M 55 -26 Q 61 -29 60 -21 L 57 -16 Q 54 -15 54 -18','#8c614d',1.4);g.restore()}
}
 const face='M -53 -66 L -47 -81 Q -27 -96 0 -94 Q 32 -96 50 -79 L 55 -48 Q 53 -37 52 -29 Q 55 -20 53 -13 Q 50 -7 45 -2 Q 39 6 41 14 Q 35 24 26 29 Q 18 34 10 34 Q 0 35 -10 34 Q -18 34 -26 29 Q -35 24 -41 14 Q -39 6 -45 -2 Q -50 -7 -53 -13 Q -55 -20 -52 -29 Z';
 wash(g,face,grad(g,-39,-85,49,34,[[0,p.face[0]],[.37,p.face[1]],[.76,p.face[2]],[1,p.face[3]]]),[-62,-97,124,135],182,3);
 g.save();g.clip(new Path2D(face));
 // Carved planes at temples, cheekbones and jaw rather than round rosy cheeks.
 shape(g,'M -53 -55 Q -43 -43 -37 -35 Q -39 -24 -44 -14 Q -35 -8 -29 -4 Q -35 4 -35 11 Q -32 22 -26 28 Q -35 23 -41 14 Q -38 6 -45 -2 Q -51 -8 -53 -14 Z','#76503d70',null);
 shape(g,'M 48 -63 L 55 -48 Q 53 -37 52 -29 Q 55 -20 53 -13 Q 50 -7 45 -2 Q 39 6 41 14 Q 35 24 26 29 L 12 34 Q 24 24 28 17 Q 24 10 27 5 Q 30 -1 34 -4 L 44 -16 Q 43 -25 39 -33 Z','#65433370',null);
 shape(g,'M -50 -15 Q -38 -15 -31 -12 Q -24 -9 -23 -6 Q -31 -3 -40 -5 Q -47 -8 -50 -15 Z','#e1ba9155',null);shape(g,'M 50 -15 Q 38 -15 31 -12 Q 24 -9 23 -6 Q 31 -3 40 -5 Q 47 -8 50 -15 Z','#d6ae854d',null);
 // Dark short beard, intentionally broken edge so it looks like stubble, not a full beard.
 const beard='M -50 -10 Q -44 -2 -40 2 Q -36 8 -34 11 Q -28 16 -24 16 L -13 12 Q 0 9 13 12 L 24 16 Q 28 16 34 11 Q 36 8 40 2 Q 44 -2 50 -10 L 41 14 Q 35 24 26 29 Q 18 34 10 34 Q 0 35 -10 34 Q -18 34 -26 29 Q -35 24 -41 14 Z';
 if(id==='human'||id==='dwarf'||id==='orc') {shape(g,beard,'#56453652',null);
 g.save();g.clip(new Path2D(beard));const st=rand(838);for(let i=0;i<345;i++){const x=-56+st()*112,y=-14+st()*51;line(g,'M '+x+' '+y+' l '+(.3+st()*.8)+' '+(.8+st()*1.7),i%3?'#493a3266':'#72544280',.6)}g.restore();}
 g.restore();
 // Compact weathered cut: short sides, low swept-back top and a few irregular locks.
 const hair='M -54 -28 L -59 -43 L -60 -65 Q -59 -82 -48 -94 L -51 -101 L -35 -99 Q -20 -109 -5 -109 L 3 -116 L 11 -109 Q 27 -111 40 -101 L 48 -105 L 49 -94 Q 59 -86 61 -73 L 58 -48 L 52 -30 L 47 -38 L 46 -60 Q 37 -74 23 -80 L 14 -73 L 17 -85 Q 1 -73 -16 -72 L -11 -81 Q -31 -72 -42 -58 L -46 -37 Z';
 wash(g,hair,grad(g,-39,-113,48,-32,[[0,p.hair[0]],[.32,p.hair[1]],[.68,p.hair[2]],[1,p.hair[3]]]),[-62,-117,125,91],381,2.8);
 shape(g,'M -48 -91 Q -26 -108 4 -105 Q -13 -94 -35 -82 L -43 -69 Z','#ad95704a',null);
 shape(g,'M 6 -105 Q 30 -106 43 -94 L 48 -80 Q 31 -96 20 -95 Z','#b49b7630',null);
 for(const d of ['M -53 -78 Q -44 -91 -29 -96','M -42 -67 Q -27 -88 -9 -97','M -20 -78 Q 0 -94 12 -105','M 21 -85 Q 30 -94 33 -98','M 43 -91 Q 54 -78 54 -63','M -56 -60 L -51 -45 M 54 -59 L 50 -44'])line(g,d,'#382e28',1.45);
 // Restrained gray strands at the temples add age without changing the facial features.
 line(g,'M -54 -58 L -50 -45 M -52 -61 L -47 -48 M 54 -56 L 50 -44',id==='human'?'#aa9881a0':p.hair[0],1.35);
 if(id==='elf'){
  wash(g,'M -55 -30 Q -64 -71 -49 -93 Q -32 -116 0 -112 Q 34 -117 51 -94 Q 63 -76 52 -29 L 43 -44 L 38 -69 Q 19 -89 3 -90 Q -15 -72 -35 -68 L -47 -38 Z',grad(g,-40,-112,45,-28,[[0,'#e4d6b1'],[.45,'#bba981'],[1,'#716650']]),[-65,-118,130,97],761,2.7);
  for(const d of ['M -48 -88 Q -34 -102 -10 -104','M -44 -55 Q -30 -83 -9 -94','M 12 -101 Q 39 -92 46 -66'])line(g,d,'#887b60',1.6);
 }
 if(id==='orc'){
  wash(g,'M -57 -67 Q -50 -92 -30 -99 L -18 -109 L -7 -103 L 0 -115 L 11 -102 L 21 -109 Q 40 -100 51 -83 L 56 -66 Q 37 -77 23 -76 Q 1 -93 -23 -76 L -47 -61 Z',grad(g,-35,-109,40,-65,[[0,'#4e4938'],[1,'#292b23']]),[-58,-116,116,57],244,2.6);
 }
 if(id==='demon'||id==='dragon'){
  for(const side of [-1,1]){g.save();g.scale(side,1);const horn=id==='demon'?'M 34 -86 Q 54 -93 61 -113 Q 69 -129 64 -149 Q 83 -131 78 -108 Q 72 -83 52 -73 Z':'M 34 -88 Q 50 -99 52 -123 L 69 -146 Q 66 -121 77 -117 Q 70 -96 53 -77 Z';wash(g,horn,grad(g,39,-80,77,-145,[[0,id==='demon'?'#4d394b':'#766342'],[.55,id==='demon'?'#8d7687':'#b8a47c'],[1,'#dbc9a6']]),[33,-151,49,79],191,2.7);line(g,'M 53 -91 Q 62 -103 65 -115','#e4d1ad62',1.5);g.restore()}
 }
 // Minimal chibi eyes: one horizontal stroke and one round dot below it, no whites or lower lids.
 line(g,'M -41 -33 L -15 -29 M 15 -29 L 41 -33','#3b3029',2.8);
 for(const side of [-1,1]){g.save();g.scale(side,1);
 line(g,'M 14 -17 L 38 -17','#352b26',3.2);
 oval(g,25,-10.9,3.3,3.3,'#302722');g.restore()}
 // Defined bridge, weathered brow crease, unsmiling mouth.
 shape(g,'M -1 -20 L -6 -2 Q -1 4 7 -1 L 3 -6 Z','#9d70533e',null);
 line(g,'M 1 -18 Q 0 -10 -4 -2 Q 0 2 6 -1','#835c46',1.9);
 line(g,'M -5 -29 L -3 -24 M 5 -30 L 3 -25','#79523e80',1.2);
 line(g,'M -12 13 L -5 12 L 5 12 L 12 13','#49352c',2.2);
 line(g,'M -5 18 Q 0 20 5 18','#b68a65',1.35);
 line(g,'M -23 5 Q -18 9 -17 14 M 23 5 Q 18 9 17 14','#80563f70',1.3);
 line(g,'M -43 0 Q -35 3 -33 7 L -31 12 M 43 0 Q 35 3 33 7 L 31 12','#78503d85',1.6);
 // Old healed scar on one cheek, not a fresh wound.
 line(g,'M -41 -9 L -36 -1 L -31 7','#845842',1.8);
 line(g,'M -39 -10 L -34 -2 L -29 6','#d9b590',.9);
 if(id==='dwarf'){
  const beard2='M -48 -5 Q -42 5 -31 13 L -20 13 Q -11 5 0 12 Q 12 5 20 13 L 32 13 Q 42 5 48 -5 L 44 25 Q 39 43 23 53 L 12 61 L 0 55 L -12 61 L -25 53 Q -41 43 -44 25 Z';
  wash(g,beard2,grad(g,-40,-8,37,57,[[0,'#ae7548'],[.45,'#825033'],[1,'#4b3027']]),[-49,-9,98,73],911,2.8);
  for(const x of [-36,-25,-14,0,14,25,36])line(g,'M '+x+' 14 Q '+(x*.85)+' 32 '+(x*.57)+' 51','#4f342b',1.7);
  line(g,'M -24 12 Q -12 5 0 14 Q 12 5 24 12','#c18b5c',3);
  line(g,'M -10 17 L 10 17','#463128',1.8);
 }
 if(id==='orc'){
  for(const side of [-1,1]){g.save();g.scale(side,1);wash(g,'M 19 19 Q 26 6 31 2 L 29 21 Q 23 26 19 19 Z',grad(g,18,5,30,23,[[0,'#e0d3ae'],[1,'#a09677']]),[18,1,15,26],80,1.5);g.restore()}
 }
 if(id==='dragon'){
  for(const side of [-1,1]){g.save();g.scale(side,1);for(const [x,y] of [[46,-33],[43,-25],[48,-20],[42,-15],[36,-9],[45,-6],[31,-2]]){const sc='M '+(x-4)+' '+y+' l 4 -4 l 4 3 l -1 4 l -3 3 Z';shape(g,sc,grad(g,x-4,y-4,x+4,y+6,[[0,'#d2b887'],[1,'#846844']]),'#735a40',.8)}g.restore()}
 }
});
parts.neck=layer(g=>{wash(g,'M -20 -12 L 20 -12 L 22 13 Q 0 27 -22 13 Z',skin(g,-17,-12,17,20),[-23,-13,46,37],76)});
parts.body=layer(g=>{
 const w=canvasRigSpec(id).arms.R.S[0]-160,extra=w/.91-48.5;
 const tunic='M '+(-44-extra)+' -37 Q -24 -43 -14 -41 Q 0 -23 15 -41 Q 32 -43 '+(46+extra)+' -35 Q '+(51+extra)+' -26 '+(49+extra)+' -14 L 34 5 L 36 22 L 42 54 Q 24 62 10 56 L 0 49 L -11 59 Q -28 64 -45 54 L -37 23 L -34 5 L '+(-49-extra)+' -14 Q '+(-51-extra)+' -26 '+(-44-extra)+' -37 Z';
 wash(g,tunic,cloth(g,-35,-41,38,57),[-61,-47,122,112],91,2.8);
 shape(g,'M -42 -35 Q -31 -9 -34 21 L -43 53 L -32 56 L -17 24 Q -18 -10 -11 -31 Z','#c1c49a38',null);
 shape(g,'M 41 -33 Q 27 -9 30 22 L 39 55 L 42 54 L 36 21 L 48 -8 Z','#354c3b72',null);
 line(g,'M -33 -30 Q -23 -13 -29 -2 M 31 -28 Q 22 -10 29 1 M -25 14 Q -20 3 -21 -4 M 16 7 Q 23 15 20 22 M -33 49 Q -23 40 -20 32 M 23 32 Q 24 45 31 52','#455848',1.8);
 line(g,'M -41 49 Q -27 56 -12 53 M 13 52 Q 26 56 39 50','#b5bca07a',1.8);
 shape(g,'M -18 -42 Q 0 -26 18 -42 L 21 -35 Q 7 -17 0 -17 Q -11 -19 -21 -35 Z','#c5b897',ink,1.7);
 shape(g,'M -10 -35 L 0 -23 L 10 -35 L 5 -9 L -5 -9 Z','#b6a485',ink,1.25);
 for(const y of [-28,-22,-16])line(g,'M -4 '+y+' L 4 '+(y+4)+' M 4 '+y+' L -4 '+(y+4),'#59483a',1.25);
 const belt='M -40 18 Q 0 25 38 17 L 41 31 Q 0 40 -41 32 Z';
 wash(g,belt,leather(g,0,18,0,35),[-42,17,84,23],114,2.1);
 shape(g,'M -9 23 L 9 23 L 10 35 L -10 35 Z','#ae9a72','#46392d',1.8);
 shape(g,'M -5 26 L 5 26 L 5 32 L -5 32 Z','#52463b',null);line(g,'M -5 29 L 5 29','#c8b58a',1.3);
 for(const x of [-33,-24,20,29])oval(g,x,27,1.1,1.1,'#392d25');
});
parts.leg=layer(g=>{
 const leg='M -19 -7 Q 0 -12 19 -7 L 20 19 Q 16 29 15 39 L -14 39 Q -18 26 -20 14 Z';
 wash(g,leg,grad(g,-18,-7,19,39,[[0,'#827562'],[.48,'#645b4e'],[1,'#46413c']]),[-22,-10,44,50],166,2.5);
 line(g,'M -12 4 Q -7 17 -11 26 M 11 14 L 7 29','#a5987a5c',1.65);
 const boot='M -16 30 Q -1 34 16 30 L 17 46 Q 22 52 27 58 Q 31 65 26 69 Q 8 75 -19 70 Q -25 65 -22 59 L -17 48 Z';
 wash(g,boot,leather(g,-19,35,23,70),[-26,29,56,47],713,2.7);
 shape(g,'M -16 32 Q 0 36 16 32 L 17 40 Q 0 44 -17 40 Z','#a1825e',ink,1.7);
 line(g,'M -13 44 Q 0 49 14 43 M -15 53 Q -6 51 2 55 M 8 56 Q 20 55 24 62','#b89a6c75',1.45);
 shape(g,'M -22 64 Q 1 69 28 63 L 27 70 Q 5 77 -22 71 Z','#44372c',ink,1.5);
});
parts.upper=layer(g=>{
 const d='M -11 -4 Q -3 -8 7 -7 Q 15 -5 16 5 Q 18 18 14 30 Q 0 37 -13 30 Q -16 19 -15 7 Q -15 0 -11 -4 Z';
 wash(g,d,cloth(g,-15,-8,16,37),[-21,-11,43,50],171,2.5);
 line(g,'M -10 4 Q -13 15 -9 22 M 7 1 Q 13 13 10 23','#a4b08a80',1.7);
 shape(g,'M -13 26 Q 0 30 14 26 L 14 33 Q 0 37 -13 33 Z','#536951',ink,1.8);
});
parts.fore=layer(g=>{
 wash(g,'M -11 -5 Q 0 -9 11 -5 L 12 14 Q 9 24 8 29 L -9 29 Q -13 17 -12 4 Z',skin(g,-12,-6,11,31),[-14,-9,29,41],176,2.3);
 const cuff='M -12 11 Q 0 14 12 11 L 10 26 Q 0 31 -11 26 Z';wash(g,cuff,leather(g,-11,11,10,29),[-13,10,27,22],211,1.8);
 line(g,'M -10 16 Q 0 19 10 16 M -9 23 Q 0 26 9 23','#b39a70',1.1);
});
parts.hand=layer(g=>{
 wash(g,'M -9 -6 Q 0 -9 8 -6 Q 15 -1 13 8 L 9 15 Q 1 19 -8 14 Q -14 10 -13 3 Z',skin(g,-10,-7,11,16),[-15,-10,31,30],343,2.2);
 line(g,'M -7 5 Q 0 1 7 4 M -3 5 L -2 11 M 2 4 L 4 11 M 7 4 L 9 9','#a16d4e',1.25);
});

 // Native 001.12 proportions: one common local unit scale, with race-specific shoulder/hip spacing.
 const mapped=fn=>{const c=document.createElement('canvas');c.width=320;c.height=332;fn(c.getContext('2d'));return c};
 function place(g,c,x,y,k=1,a=0,mirror=1){g.save();g.translate(x,y);g.rotate(a);g.scale(k*mirror,k);g.drawImage(c,-OR,-OR,L,L);g.restore()}
 const rig=canvasRigSpec(id),k=rig.unit,out={};
 out.head=mapped(g=>place(g,parts.head,...rig.head,k));
 out.torso=mapped(g=>{place(g,parts.neck,...rig.neck,k);place(g,parts.body,...rig.body,k)});
 out.legs=mapped(g=>{place(g,parts.leg,...rig.hips.L,k,0,-1);place(g,parts.leg,...rig.hips.R,k)});
 for(const side of ['L','R']){const {S,E,H,a,b}=rig.arms[side];
 out['upper'+side]=mapped(g=>place(g,parts.upper,...S,k,a));
 out['fore'+side]=mapped(g=>place(g,parts.fore,...E,k,a+b));
 out['hand'+side]=mapped(g=>place(g,parts.hand,...H,k,a+b));
 }
 if(id==='demon'||id==='dragon')out.back=mapped(g=>{
 const dragon=id==='dragon';for(const side of [-1,1]){g.save();g.translate(160,0);g.scale(side,1);
 const wing=dragon?'M 33 177 Q 46 137 72 94 Q 93 65 149 78 Q 129 103 145 151 Q 119 143 119 196 Q 86 181 61 224 Q 49 191 33 177 Z':'M 33 178 Q 49 116 74 87 Q 111 48 151 65 Q 130 92 146 151 Q 119 137 120 193 Q 88 177 62 221 Q 48 189 33 178 Z';
 wash(g,wing,grad(g,55,75,145,220,[[0,dragon?'#b7a27a':'#826078'],[.45,dragon?'#947e58':'#604256'],[1,dragon?'#504837':'#342835']]),[31,61,124,166],332,3.5);
 for(const rib of ['M 33 178 Q 51 132 74 87','M 74 87 Q 111 70 149 72','M 74 87 Q 115 110 145 151','M 74 87 Q 101 137 120 193','M 74 87 Q 70 160 62 221']){line(g,rib,'#352c29',4.4);line(g,rib,dragon?'#a68c62':'#826179',2.2)}
 shape(g,'M 70 91 Q 71 74 85 65 L 80 85 Z',dragon?'#dac8a0':'#b1a0a8','#382e28',1.7);g.restore()}
 });
 return out;
}
