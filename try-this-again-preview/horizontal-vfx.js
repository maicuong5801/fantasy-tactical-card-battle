// Adventure 023: custom Canvas 2D compositions for every named skill. Presentation only.
const SkillVFX=(()=>{
const PI=Math.PI,T=2*PI,cl=n=>Math.max(0,Math.min(1,n)),mix=(a,b,t)=>a+(b-a)*t,ink='#272431',white='#fff5da';
function path(g,fn,fill,edge,w=3){g.beginPath();fn(g);if(fill){g.fillStyle=fill;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke()}}
function poly(g,p,c,e=ink,w=3){path(g,a=>{a.moveTo(...p[0]);p.slice(1).forEach(v=>a.lineTo(...v));a.closePath()},c,e,w)}
function line(g,p,c,w=5){const fn=a=>{a.moveTo(...p[0]);p.slice(1).forEach(v=>a.lineTo(...v))};path(g,fn,null,ink,w+3);path(g,fn,null,c,w);path(g,fn,null,white,Math.max(1,w*.22))}
function oval(g,x,y,rx,ry,c,e,w=3){path(g,a=>a.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,T),c,e,w)}
function ring(g,x,y,rx,ry,c,w=4){oval(g,x,y,rx,ry,null,ink,w+3);oval(g,x,y,rx,ry,null,c,w)}
function at(g,x,y,a,k,fn){g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);fn();g.restore()}
function star(g,x,y,r,c,n=4,a=0){poly(g,Array.from({length:n*2},(_,i)=>{const z=a+i*PI/n,d=i%2?r*.26:r;return [x+Math.cos(z)*d,y+Math.sin(z)*d]}),c,ink,2)}
function regular(g,x,y,r,n,a,c,e=ink,w=3){poly(g,Array.from({length:n},(_,i)=>[x+Math.cos(a+i*T/n)*r,y+Math.sin(a+i*T/n)*r]),c,e,w)}
function burst(g,q,c,n=8,r=80){for(let i=0;i<n;i++){let a=i*T/n+q*.5,d=r*(.5+.5*q);star(g,Math.cos(a)*d,Math.sin(a)*d*.8,7+i%3*3,c,4,a)}}
function rays(g,c,n=8,r=88){for(let i=0;i<n;i++){let a=i*T/n;line(g,[[Math.cos(a)*43,Math.sin(a)*35],[Math.cos(a)*r,Math.sin(a)*r*.8]],c,4)}}
function blade(g,x,y,a,L,w,c){at(g,x,y,a,1,()=>{poly(g,[[-L*.4,-w/2],[L*.22,-w/2],[L*.55,0],[L*.22,w/2],[-L*.4,w/2]],c);line(g,[[-L*.37,0],[L*.45,0]],white,2);line(g,[[-L*.45,-w*.85],[-L*.45,w*.85]],'#d7ae65',5);line(g,[[-L*.63,0],[-L*.46,0]],'#a18b70',7)})}
function arrow(g,x,y,a,L,c){at(g,x,y,a,1,()=>{line(g,[[-L*.53,0],[L*.32,0]],c,6);poly(g,[[L*.55,0],[L*.2,-15],[L*.3,0],[L*.2,15]],c);poly(g,[[-L*.4,0],[-L*.63,-12],[-L*.53,0],[-L*.63,12]],c)})}
function slash(g,x,y,a,r,c,k=.45){at(g,x,y,a,1,()=>{path(g,p=>{p.moveTo(-r*.85,-r*.62);p.bezierCurveTo(r*.35,-r*1.05,r*1.12,-r*.26,r*.87,r*.54);p.quadraticCurveTo(r*.6,r*.97,r*.17,r);p.bezierCurveTo(r*(.76-k),r*.25,r*(.53-k),-r*.5,-r*.85,-r*.62);p.closePath()},c,ink,3);path(g,p=>{p.moveTo(-r*.63,-r*.64);p.quadraticCurveTo(r*.88,-r*.8,r*.88,r*.45)},null,white,3)})}
function cross(g,x,y,r,c){poly(g,[[x-r*.3,y-r],[x+r*.3,y-r],[x+r*.3,y-r*.3],[x+r,y-r*.3],[x+r,y+r*.3],[x+r*.3,y+r*.3],[x+r*.3,y+r],[x-r*.3,y+r],[x-r*.3,y+r*.3],[x-r,y+r*.3],[x-r,y-r*.3],[x-r*.3,y-r*.3]],c)}
function heart(g,x,y,r,c){at(g,x,y,0,r/30,()=>path(g,p=>{p.moveTo(0,30);p.bezierCurveTo(-8,20,-39,1,-29,-17);p.bezierCurveTo(-21,-31,-6,-27,0,-13);p.bezierCurveTo(6,-27,21,-31,29,-17);p.bezierCurveTo(39,1,8,20,0,30);p.closePath()},c,ink,3))}
function shield(g,x,y,k,c,mark){at(g,x,y,0,k,()=>{const fn=p=>{p.moveTo(0,-61);p.lineTo(50,-40);p.lineTo(46,7);p.quadraticCurveTo(35,47,0,64);p.quadraticCurveTo(-35,47,-46,7);p.lineTo(-50,-40);p.closePath()};path(g,fn,c+'40',ink,8);path(g,fn,null,c,5);mark?.()})}
function leaf(g,x,y,a,r,c){at(g,x,y,a,1,()=>{path(g,p=>{p.moveTo(0,r*.8);p.quadraticCurveTo(-r*.83,0,0,-r);p.quadraticCurveTo(r*.83,0,0,r*.8);p.closePath()},c,ink,2);line(g,[[0,r*.55],[0,-r*.5]],'#e4efc2',1.5)})}
function flame(g,x,y,r,c){path(g,p=>{p.moveTo(x-r*.62,y+r*.6);p.bezierCurveTo(x-r,y-r*.15,x-r*.32,y-r*.33,x-r*.36,y-r);p.quadraticCurveTo(x+r*.12,y-r*.72,x+r*.17,y-r*.12);p.lineTo(x+r*.5,y-r*.59);p.bezierCurveTo(x+r*1.07,y-r*.02,x+r*.72,y+r*.75,x,y+r*.78);p.closePath()},c,ink,2.5);path(g,p=>{p.moveTo(x-r*.2,y+r*.5);p.quadraticCurveTo(x-r*.3,y,x,y-r*.24);p.quadraticCurveTo(x+r*.4,y+r*.27,x+r*.18,y+r*.5);p.closePath()},'#fff0b7',null)}
function bolt(g,x,y,a,L,c){at(g,x,y,a,1,()=>poly(g,[[-10,-L*.55],[25,-L*.55],[4,-L*.08],[30,-L*.08],[-24,L*.55],[-7,L*.08],[-32,L*.08]],c))}
function gem(g,x,y,r,c){poly(g,[[x,y-r],[x+r*.62,y],[x,y+r],[x-r*.62,y]],c);line(g,[[x,y-r*.8],[x,y+r*.8]],white,2)}
function chain(g,x,y,a,L,c,n=6){at(g,x,y,a,1,()=>{for(let i=0;i<n;i++)at(g,(i/(n-1)-.5)*L,0,i%2?.4:-.4,1,()=>ring(g,0,0,15,8,c,4))})}
function cracks(g,x,y,r,c,n=8){for(let i=0;i<n;i++){let a=i*T/n+.2,dx=Math.cos(a),dy=Math.sin(a)*.42;line(g,[[x,y],[x+dx*r*.34+5,y+dy*r*.34-4],[x+dx*r*.65-5,y+dy*r*.65+4],[x+dx*r,y+dy*r]],c,4)}}
function shards(g,q,c,n=7,r=84){for(let i=0;i<n;i++){let a=i*T/n,d=r*(.55+.45*q);at(g,Math.cos(a)*d,Math.sin(a)*d*.8,a+q,1,()=>poly(g,[[-10,-11],[13,-4],[5,14],[-7,7]],c,ink,2))}}
function sigil(g,r,n,c,a=0){ring(g,0,0,r,r,c,3);regular(g,0,0,r*.8,n,a,null,c,3);for(let i=0;i<n;i++)star(g,Math.cos(a+i*T/n)*r,Math.sin(a+i*T/n)*r,7,c)}
function wing(g,s,c){g.save();g.scale(s,1);path(g,p=>{p.moveTo(0,24);p.quadraticCurveTo(34,-8,69,-59);p.lineTo(56,-14);p.lineTo(75,-24);p.lineTo(49,13);p.lineTo(59,11);p.lineTo(28,38);p.quadraticCurveTo(12,44,0,24);p.closePath()},c,ink,3);line(g,[[12,25],[34,6],[56,-28]],white,2);g.restore()}
function skull(g,x,y,k,c){at(g,x,y,0,k,()=>{path(g,p=>{p.moveTo(-28,1);p.bezierCurveTo(-44,-32,-19,-48,0,-48);p.bezierCurveTo(19,-48,44,-32,28,1);p.lineTo(17,11);p.lineTo(15,28);p.lineTo(-15,28);p.lineTo(-17,11);p.closePath()},c,ink,3);oval(g,-14,-13,9,8,ink);oval(g,14,-13,9,8,ink);poly(g,[[0,-6],[-5,3],[5,3]],ink);for(let i=-9;i<=9;i+=6)line(g,[[i,15],[i,25]],'#655969',1.5)})}
function fist(g,x,y,a,k,c){at(g,x,y,a,k,()=>{poly(g,[[-27,13],[-34,-9],[-24,-28],[-7,-33],[7,-29],[20,-30],[33,-15],[34,2],[22,25],[-9,31]],c);for(let i=0;i<4;i++)poly(g,[[-27+i*15,-26],[-14+i*15,-26],[-12+i*15,-4],[-25+i*15,-4]],c,ink,2);line(g,[[-21,8],[3,1],[15,14]],white,4)})}
function pillar(g,x,y,h,w,c){poly(g,[[x-w,y],[x-w*.3,y-h],[x+w*.3,y-h],[x+w,y]],c+'72',c,2.5)}
const art={
'Thánh Kiếm Hộ Mệnh':(g,q)=>{shield(g,0,0,1,'#f2cd72',()=>blade(g,0,0,-PI/2,92,18,'#fff1b2'));wing(g,-1,'#f2cd72');wing(g,1,'#f2cd72');star(g,0,-75,17,white)},
'Liên Trảm':(g,q,j)=>{slash(g,-15,-13,-.7+j*1.5,72,'#ffe3ac',.55);slash(g,18,14,2.3+j*1.5,65,'#e3aa66',.49);burst(g,q,'#ffeac4',5)},
'Ma Kiếm Xâm Thực':(g,q)=>{slash(g,0,0,-.35,87,'#a365e3',.6);for(let i=0;i<5;i++)gem(g,-39+i*19,31+Math.sin(i*2)*15,14,'#7744a7');line(g,[[-40,45],[-21,19],[-30,0],[0,-18],[18,-55]],'#53296f',6)},
'Thánh Vực':(g,q)=>{ring(g,0,45,76,22,'#f2c777',5);for(let i=-2;i<=2;i++)pillar(g,i*30,40,105-Math.abs(i)*13,10,'#ffdf82');cross(g,0,-14,30,white)},
'Phá Sơn':(g,q)=>{poly(g,[[-78,42],[-50,-1],[-26,-52],[-7,-22],[9,-37],[31,6],[56,-7],[78,42]],'#a99478');line(g,[[-13,-66],[-21,-22],[0,-7],[-15,20],[12,48]],'#f6cb89',8);cracks(g,0,48,85,'#e8b16b');shards(g,q,'#b79c81',6)},
'Ma Kiếm Chấn Địa':(g,q)=>{blade(g,0,-20,PI/2,124,23,'#b584f1');cracks(g,0,53,100,'#d291ff',9);for(let i=-3;i<=3;i++)if(i)gem(g,i*23,46-Math.abs(i)*13,20,'#9362dc')},
'Bất Động Thành':(g,q)=>{for(let i=-2;i<=2;i++){let x=i*28,y=18-Math.abs(i)*5;poly(g,[[x-13,y+37],[x-13,y-35],[x-7,y-35],[x-7,y-50],[x+5,y-50],[x+5,y-35],[x+13,y-35],[x+13,y+37]],i%2?'#7d929c':'#a7b8c0');line(g,[[x-12,y],[x+12,y]],'#465660',2)}ring(g,0,55,78,16,'#b9c9d3')},
'Ma Pháp Phản Chấn':(g,q)=>{regular(g,0,0,69,6,PI/6,'#487eaa45','#84caff',5);for(let i=0;i<6;i++){let a=i*T/6;gem(g,Math.cos(a)*44,Math.sin(a)*44,18,'#b8e9ff')}arrow(g,-8,-4,-.6,100,'#d5f3ff');arrow(g,8,13,2.5,82,'#619ce4')},
'Phúc Âm':(g,q)=>{wing(g,-1,'#ffdf83');wing(g,1,'#ffdf83');path(g,p=>{p.moveTo(-12,-22);p.quadraticCurveTo(0,-62,12,-22);p.lineTo(25,12);p.lineTo(-25,12);p.closePath()},'#dfb85c',ink);oval(g,0,15,28,7,'#9f7347',ink);oval(g,0,23,7,6,white);for(let i=0;i<4;i++)ring(g,0,15,35+i*14,10+i*7,'#ffe5a2',2.5)},
'Huyết Nộ':(g,q)=>{for(let i=-2;i<=2;i++)flame(g,i*28,8-Math.abs(i)*7,48-Math.abs(i)*5,i%2?'#c13c55':'#e66754');fist(g,0,-2,-.18,.95,'#edb1a2');shards(g,q,'#c3463d')},
'Chấn Hồn':(g,q)=>{for(let i=0;i<3;i++){let r=37+i*20;at(g,0,0,q*2+i*.6,1,()=>ring(g,0,0,r,r*.82,i?'#b68aeb':'#eee0ff',5-i))}skull(g,0,8,.8,'#cab4ef');burst(g,q,'#d4b3ff',4)},
'Giải Độc':(g,q)=>{for(let i=0;i<7;i++){let a=i*T/7;oval(g,Math.cos(a)*58,Math.sin(a)*40,9,13,'#618d4f',ink)}poly(g,[[-17,-54],[17,-54],[17,-30],[38,10],[30,42],[-30,42],[-38,10],[-17,-30]],'#a3e8c2');oval(g,0,20,27,16,'#40a978');cross(g,0,5,20,'#f3ffdf');burst(g,q,'#b8f6c4',5)},
'Đoạt Mệnh':(g,q)=>{blade(g,0,-9,.65,150,18,'#ffcca0');blade(g,0,-9,2.5,150,18,'#e87160');regular(g,0,-9,23,4,0,null,'#ff665e',4);for(let i=0;i<3;i++)line(g,[[-75,33+i*9],[-38,17+i*9]],'#e4b7a5',4)},
'Ảnh Độc':(g,q)=>{for(let i=0;i<4;i++){let x=-49+i*32,y=27-Math.sin(i*2)*20;oval(g,x,y,25,19,'#557a3c88',ink,2);oval(g,x-5,y-7,9,7,'#a3d85a')}blade(g,-17,-23,-.7,91,15,'#7a9b45');blade(g,27,-18,2.6,91,15,'#a8d864');for(let i=0;i<3;i++)oval(g,-30+i*30,53,9,5,'#92cd52')},
'Hộ Mệnh':(g,q)=>{for(let i=0;i<8;i++){let a=i*T/8;leaf(g,Math.cos(a)*55,Math.sin(a)*50,a+PI/2,29,'#8fc477')}heart(g,0,0,32,'#e3f4b6');ring(g,0,48,65,16,'#c1ed91')},
'Hoành Trảm':(g,q)=>{path(g,p=>{p.moveTo(-98,-10);p.bezierCurveTo(-20,-63,61,-52,99,-3);p.bezierCurveTo(39,-18,-38,16,-98,13);p.closePath()},'#f7bd79',ink,4);path(g,p=>{p.moveTo(-90,0);p.quadraticCurveTo(4,-42,89,-5)},null,white,6);for(let i=0;i<3;i++)line(g,[[-75,23+i*9],[53-i*13,20+i*9]],'#db955d',3)},
'Huyết Nguyệt':(g,q)=>{oval(g,4,-12,48,48,'#782d51',ink);slash(g,0,-5,-.65,79,'#e65785',.52);for(let i=0;i<5;i++)flame(g,-43+i*20,41+Math.sin(i)*7,15,'#a83a61')},
'Tịnh Tâm':(g,q)=>{for(let i=-3;i<=3;i++)at(g,i*17,22,PI*.12*i,1,()=>path(g,p=>{p.moveTo(0,23);p.quadraticCurveTo(-32,-10,0,-48);p.quadraticCurveTo(32,-10,0,23);p.closePath()},i%2?'#8bb5e1':'#b8dfff',ink,2));ring(g,0,48,66,15,'#e6f6ff');star(g,0,-57,16,white)},
'Tam Liên Kích':(g,q,j)=>{[[-46,-30],[38,-27],[0,29]].forEach(([x,y],i)=>{g.save();g.globalAlpha*=i===j%3?1:.58;fist(g,x,y,[-.65,.65,0][i],.85,'#edbf83');g.restore()});star(g,0,-2,26,'#fff2c6',6)},
'Trì Trệ Chú':(g,q)=>{chain(g,0,-19,.63,138,'#a79acb');chain(g,0,19,-.63,138,'#c1b2ec');poly(g,[[-22,-15],[22,-15],[22,23],[-22,23]],'#7b679c');ring(g,0,-16,13,18,'#c4b2f2');oval(g,0,5,4,6,ink)},
'Sinh Mệnh Chi Kiếm':(g,q)=>{blade(g,0,-10,-PI/2,136,24,'#a8e0ad');for(let i=0;i<5;i++){let s=i%2?1:-1;leaf(g,s*(24+i*8),38-i*17,s*.8,21,'#6cba8e')}ring(g,0,49,61,15,'#c5f0af')},
'Nhất Thiểm':(g,q)=>{poly(g,[[-104,12],[-25,-8],[8,-19],[104,-15],[23,0],[-13,17]],'#e7f7ff');line(g,[[-99,-10],[99,-26]],'#bddfff',4);line(g,[[-91,28],[90,9]],'#b4cced',3);star(g,20,-8,36,'#ffffff',4,.15)},
'Quỷ Nguyệt Trảm':(g,q)=>{slash(g,-11,-3,-.9,83,'#a72b59',.64);slash(g,18,0,2.2,57,'#601f45');poly(g,[[-49,-34],[-67,-70],[-26,-52],[-10,-37]],'#55223c');poly(g,[[49,-34],[67,-70],[26,-52],[10,-37]],'#55223c');shards(g,q,'#ee648a')},
'Đại Trị Liệu':(g,q)=>{pillar(g,0,49,129,51,'#d6f4ab');cross(g,0,-4,39,'#eaffb7');for(let i=0;i<6;i++)cross(g,Math.cos(i*T/6)*69,Math.sin(i*T/6)*51,10,'#b1e990');ring(g,0,50,72,18,'#daffb2')},
'Ma Lực Cường Hóa':(g,q)=>{fist(g,0,-6,-.45,1.5,'#d99d58');for(let i=0;i<6;i++){let a=i*T/6;bolt(g,Math.cos(a)*68,Math.sin(a)*60,a,37,'#ffce7a')}ring(g,0,47,73,18,'#eda44e')},
'Ma Lực Bộc Phát':(g,q)=>{star(g,0,0,88,'#72a9ed',10,q);star(g,0,0,58,'#b5e3ff',8,-q);oval(g,0,0,21,21,'#f0fcff','#4e84b6');shards(g,q,'#a3d7ff',8,91)},
'Chuyển Giao Sinh Mệnh':(g,q)=>{heart(g,-40,-3,27,'#d45e75');heart(g,42,-3,33,'#8ce0b5');for(let i=0;i<3;i++)arrow(g,-18+i*19,16-i*13,-.2,28,'#eaf9c4');for(let i=0;i<4;i++)star(g,-58+i*38,38-i%2*64,9,'#bdf2ce')},
'Huyết Liêm':(g,q)=>{slash(g,4,-15,1.4,81,'#dd5363',.56);line(g,[[-47,62],[36,-46]],'#b7a08f',7);for(let i=0;i<5;i++)heart(g,52-i*25,43-Math.sin(i*.7)*29,9,'#d66176');arrow(g,-43,37,PI,58,'#f3a5a8')},
'Ấn Tử Vong':(g,q)=>{sigil(g,70,3,'#a27dc9',-PI/2);skull(g,0,7,1.17,'#d7c4df');for(let i=0;i<3;i++)flame(g,-38+i*38,46,25,'#77529b')},
'Thánh Quang':(g,q)=>{for(let i=0;i<12;i++){let a=i*T/12;poly(g,[[Math.cos(a-.07)*43,Math.sin(a-.07)*43],[Math.cos(a)*82,Math.sin(a)*82],[Math.cos(a+.07)*43,Math.sin(a+.07)*43]],'#ffdf74',ink,1.5)}oval(g,0,0,40,40,'#f5c65f',ink);oval(g,0,0,26,26,'#ffefad','#fff9d8')},
'Quán Xuyên':(g,q)=>{for(let i=0;i<3;i++)ring(g,-42+i*37,0,13+i*5,31+i*6,'#e1bb84',3);arrow(g,4,0,-.05,162,'#fff1c5');poly(g,[[66,-33],[95,0],[66,33],[74,0]],'#e5ad6f')},
'Lôi Thương':(g,q)=>{bolt(g,0,-5,.35,137,'#a7e2ff');for(let s of [-1,1])line(g,[[s*4,-37],[s*45,-22],[s*26,8],[s*63,27],[s*43,55]],'#70bfff',5);arrow(g,0,-7,.08,132,'#d1f8ff')},
'Hộ Vệ Thánh Ấn':(g,q)=>{shield(g,0,0,1.14,'#e8c581',()=>{regular(g,0,-8,33,6,PI/6,null,'#ffdd91');cross(g,0,-8,21,'#f5dfa1')});for(let i=0;i<3;i++)star(g,-57+i*57,-62,11,'#fff0b8')},
'Nghênh Kích':(g,q)=>{shield(g,-21,3,.84,'#c8d6df',()=>line(g,[[-18,10],[0,-17],[19,10]],'#f7f4d8'));blade(g,30,-2,-.6,111,24,'#e1ce9b');arrow(g,34,45,-.5,90,'#e9eddf')},
'Phong Ấn':(g,q)=>{sigil(g,68,4,'#c7a4ff',PI/4);for(let i=0;i<4;i++){let a=i*PI/2;at(g,Math.cos(a)*50,Math.sin(a)*50,a,1,()=>poly(g,[[-11,-19],[11,-19],[11,19],[-11,19]],'#9274cb'))}poly(g,[[-22,-12],[22,-12],[22,28],[-22,28]],'#b99ae9');ring(g,0,-12,14,23,'#e0caff');oval(g,0,4,5,7,ink)},
'Điều Hòa Sinh Khí':(g,q)=>{for(let i=0;i<3;i++){let y=42-i*34;const fn=p=>{p.moveTo(-71,y);p.bezierCurveTo(-22,y-33,25,y+30,71,y-5)};path(g,fn,null,ink,9);path(g,fn,null,['#73c6a6','#b2e9b8','#e4f3bb'][i],6)}leaf(g,0,-53,.15,24,'#ade1ae')},
'Phá Thế':(g,q)=>{for(let i=0;i<6;i++){let a=i*T/6;at(g,Math.cos(a)*(45+17*q),Math.sin(a)*(45+17*q),a,1,()=>poly(g,[[-19,-15],[19,-10],[11,20],[-14,15]],'#b5a68b'))}fist(g,0,0,.8,1.2,'#e7c39a');star(g,0,0,24,white,5)},
'Linh Vực':(g,q)=>{ring(g,0,0,72,57,'#87d3e3');for(let i=0;i<3;i++){let a=i*T/3+q,x=Math.cos(a)*45,y=Math.sin(a)*37;path(g,p=>{p.moveTo(x-19,y+19);p.bezierCurveTo(x-32,y-38,x+26,y-47,x+25,y-2);p.quadraticCurveTo(x+22,y+19,x+9,y+15);p.lineTo(x,y+29);p.lineTo(x-7,y+15);p.closePath()},'#a4e8ee',ink);oval(g,x-7,y-7,3,4,'#305b69');oval(g,x+8,y-7,3,4,'#305b69')}},
'Sinh Mệnh Chi Tiễn':(g,q)=>{arrow(g,0,-8,-.6,135,'#a8e5ad');for(let i=0;i<4;i++)leaf(g,-51+i*30,33-i*18,i%2?-.5:.8,22,'#5fb78c');heart(g,37,-30,24,'#d9f6a5')},
'Xuyên Tâm Tiễn':(g,q)=>{ring(g,12,0,56,56,'#ffdc8c');ring(g,12,0,27,27,'#ffdc8c');for(let s of [-1,1]){line(g,[[12+s*65,0],[12+s*36,0]],'#ffdc8c');line(g,[[12,s*65],[12,s*36]],'#ffdc8c')}arrow(g,0,0,-.1,170,'#fff3c4');star(g,12,0,18,white)},
'Tinh Vũ':(g,q)=>{for(let i=0;i<6;i++){let x=-74+i*27,y=-50+i%3*30+q*29;arrow(g,x,y,1.06,80,'#96c2ff');star(g,x+12,y+27,15,'#dbeaff',5)}star(g,0,42,32,'#b0cfff',5)},
'Trị Liệu':(g,q)=>{heart(g,0,-10,39,'#9be3a1');cross(g,0,-10,23,'#edffe0');for(let i=0;i<5;i++)cross(g,-57+i*29,45-Math.abs(i-2)*15,9,'#c0f5ba');ring(g,0,50,64,15,'#a6e6a1')},
'Tái Sinh':(g,q)=>{line(g,[[0,50],[-10,23],[7,-5],[0,-55]],'#91d1a0',8);for(let i=0;i<6;i++){let s=i%2?1:-1;leaf(g,s*(15+i%3*14),36-i*15,s*.8,25,i%2?'#99d7a0':'#5fae83')}oval(g,0,50,45,12,'#4d825e','#abdf9b');star(g,0,-65,13,'#e1ffbb')},
'Thanh Tẩy':(g,q)=>{gem(g,0,-4,59,'#d1f2f5');rays(g,'#c7f7ff');star(g,0,-4,27,'#ffffff')},
'Cứu Rỗi':(g,q)=>{wing(g,-1,'#fff0b2');wing(g,1,'#fff0b2');heart(g,0,8,36,'#f8d591');ring(g,0,-50,39,12,'#fff2a0',5);for(let i=0;i<4;i++)star(g,-45+i*30,43,11,'#fff0cb')},
'Lá Chắn Sinh Mệnh':(g,q)=>{shield(g,0,0,1.15,'#91d8a3',()=>{heart(g,0,6,30,'#bdf2b5');for(let i=0;i<3;i++)leaf(g,(i-1)*19,-26,.5*(i-1),14,'#6fb88b')});leaf(g,-57,30,-.7,26,'#87c995');leaf(g,57,30,.7,26,'#87c995')},
'Gia Tốc':(g,q)=>{for(let i=0;i<3;i++){let x=-46+i*39;poly(g,[[x-34,-48],[x-3,-48],[x+37,0],[x-3,48],[x-34,48],[x+5,0]],i===2?'#d2fbf4':'#8fdbdc')}for(let i=0;i<4;i++)line(g,[[-92,(i-1.5)*20],[-60,(i-1.5)*20]],'#e1fff7',4)},
'Suy Nhược':(g,q)=>{blade(g,0,-6,-PI/2,112,21,'#baa38a');poly(g,[[-24,-6],[-6,-19],[-10,4],[18,-9],[6,14],[26,9],[3,30]],'#694f43');for(let i=0;i<3;i++)arrow(g,-45+i*45,43,PI/2,46,'#b78b65')},
'Ma Suy':(g,q)=>{gem(g,0,-6,44,'#a391cf');for(let i=0;i<4;i++){let a=i*T/4;arrow(g,Math.cos(a)*62,Math.sin(a)*62,a,46,'#8464b6')}line(g,[[-17,-25],[6,-8],[-8,8],[15,27]],'#46315e',6);shards(g,q,'#8d7aba',5,72)},
'Phá Thủ':(g,q)=>{at(g,-19-12*q,0,-.12-q*.25,1,()=>poly(g,[[15,-57],[-38,-38],[-35,5],[-20,37],[7,57],[-2,12],[12,-4],[1,-20]],'#d5b18b'));at(g,20+12*q,0,.12+q*.25,1,()=>poly(g,[[-15,-57],[38,-38],[35,5],[20,37],[-7,57],[2,12],[-12,-4],[-1,-20]],'#d5b18b'));bolt(g,0,0,.2,98,'#ffe2b1');shards(g,q,'#b9a087',6,80)},
'Trì Trệ':(g,q)=>{poly(g,[[-38,-59],[38,-59],[15,-22],[0,-2],[15,22],[38,59],[-38,59],[-15,22],[0,-2],[-15,-22]],'#b9c6e144','#b9c6e1',4);line(g,[[-45,-60],[45,-60]],'#b9c6e1',7);line(g,[[-45,60],[45,60]],'#b9c6e1',7);poly(g,[[-25,47],[0,15],[25,47]],'#b9c6e1');for(let i=0;i<4;i++)oval(g,Math.sin(i*2)*9,-11+i*11,3,3,'#d9d5ef')},
'Cường Kích (thử)':(g,q)=>{fist(g,0,0,.1,1.65,'#e7ba82');rays(g,'#ffd494',7,88)},
'Phá giáp phép (thử)':(g,q)=>{regular(g,0,0,62,6,PI/6,'#688abf38','#a8d5fb',4);for(let i=0;i<6;i++){let a=i*T/6;gem(g,Math.cos(a)*(50+16*q),Math.sin(a)*(50+16*q),18,'#8cb9e6')}arrow(g,0,0,.1,142,'#d2efff');star(g,0,0,25,white,6)},
'Ma Khiên (thử)':(g,q)=>{for(let i=0;i<7;i++){let a=i*T/7;regular(g,Math.cos(a)*41,Math.sin(a)*41,24,6,PI/6,'#719fd14c','#99d1ff')}regular(g,0,0,27,6,PI/6,'#91b7e278','#e0f5ff',4);ring(g,0,0,76,70,'#c0e3ff')},
'Chiến Ý (thử)':(g,q)=>{line(g,[[-30,58],[-30,-61]],'#d1b68a',6);path(g,p=>{p.moveTo(-27,-59);p.quadraticCurveTo(17,-77,63,-46);p.lineTo(37,-25);p.lineTo(63,-9);p.quadraticCurveTo(18,-36,-27,-15);p.closePath()},'#c66e4b',ink);star(g,14,-39,19,'#ffd18a',5);for(let i=0;i<3;i++)flame(g,-37+i*36,41,23,'#eaad70')}
};
const has=name=>Object.prototype.hasOwnProperty.call(art,name);
function stamp(g,name,x,y,q,j,alpha,k,dir){if(!has(name)||alpha<=0)return;g.save();g.translate(Math.max(105,Math.min(695,x)),Math.max(105,Math.min(395,y)));g.scale(dir*k,k);g.globalAlpha*=cl(alpha);art[name](g,cl(q),j);g.restore()}
function draw(g,p,t,from,to){if(!p||!has(p.skillName)||!Number.isFinite(t))return false;const name=p.skillName,dir=to.x>=from.x?1:-1,self={x:from.x,y:from.y-65},enemy={x:to.x,y:to.y-65},prog=cl(t/p.duration);
if(p.offensive&&p.contacts.length){for(let j=0;j<p.contacts.length;j++){let dt=t-p.contacts[j];if(p.ranged&&dt>=-300&&dt<-100){let u=cl((dt+300)/200);stamp(g,name,mix(self.x,enemy.x,u),mix(self.y,enemy.y,u),u,j,.9,.42,dir)}if(dt>=-105&&dt<=560){let q=cl((dt+105)/665),a=dt<0?cl((dt+105)/85):dt<210?1:cl((560-dt)/350);stamp(g,name,enemy.x,enemy.y,q,j,a,.95+.15*q,dir)}}if((p.heal||p.up)&&t>=p.apply-60&&t<p.duration){let q=cl((t-p.apply+60)/Math.max(1,p.duration-p.apply+60));if(name==='Huyết Liêm'){g.save();g.globalAlpha*=1-q;heart(g,mix(enemy.x,self.x,q),mix(enemy.y,self.y,q)-22*Math.sin(PI*q),15,'#e96c87');g.restore()}else if(p.up)stamp(g,name,self.x,self.y,q,0,Math.sin(PI*q)*.85,.66,dir)}}
else{let a=p.down?enemy:self,alpha=Math.min(1,cl((t-190)/220),cl((p.duration-t)/250));stamp(g,name,a.x,a.y,prog,0,alpha,.9+.12*Math.sin(PI*prog),dir)}return true}
return {draw,has,names:Object.keys(art)};
})();