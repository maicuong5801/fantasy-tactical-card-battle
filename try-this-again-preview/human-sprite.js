// Actual raster sprites, not procedural body geometry. Atlas crops verified against alpha bounds.
const PaintedRig=(()=>{
const boxes={head:[26,3,101,116],torso:[154,5,92,119],upperR:[291,9,58,103],foreL:[56,132,34,88],upperL:[166,132,55,87],foreR:[302,134,39,86],legL:[47,234,43,119],legR:[181,233,47,117],sword:[295,230,45,126]};
const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)},mix=(a,b,t)=>a+(b-a)*t;
function pose(t,action=null,ms=0,idle=true){let w=idle?Math.sin(t*Math.PI*2/2800):0,p={bob:w*1.1,breath:1+w*.006,left:.025+w*.013,leftElbow:0,right:-.025-w*.013,rightElbow:0,blade:-.12,fx:0};if(!action)return p;p.bob=0;p.breath=1;
 if(action==='attack'){let q=clamp(ms/1050);p.left=q<.37?mix(0,2.25,smooth(q/.37)):q<.57?mix(2.25,-.85,smooth((q-.37)/.20)):mix(-.85,0,smooth((q-.57)/.43));p.leftElbow=q<.37?.42*smooth(q/.37):q<.57?mix(.42,.06,smooth((q-.37)/.2)):.06*(1-smooth((q-.57)/.43));p.blade=-.12;p.fx=q>=.43&&q<.74?Math.sin(Math.PI*(q-.43)/.31):0}
 else if(action==='skill'){let q=clamp(ms/1800),u=q<.22?smooth(q/.22):q<.78?1:1-smooth((q-.78)/.22);p.left=2.25*u;p.leftElbow=.46*u;p.blade=mix(-.12,Math.PI-p.left-p.leftElbow,u);p.fx=u*.5}
 return p}
function draw(g,atlas,x,y,k,p,opt={}){const {weapon=false,flip=false,joints=false,action=null}=opt;
 function img(id,x,y,w,h){g.drawImage(atlas,...boxes[id],x,y,w,h)}
 function mark(x,y){if(!joints)return;g.save();g.fillStyle='#7cdda9';g.strokeStyle='#203b34';g.lineWidth=1.6;g.beginPath();g.arc(x,y,3.5,0,Math.PI*2);g.fill();g.stroke();g.restore()}
 function arm(side){const left=side===-1;g.save();g.translate(side*55,-276);g.rotate(left?p.left:p.right);img(left?'upperL':'upperR',-25,-11,50,89);mark(0,0);g.translate(0,68);g.rotate(left?p.leftElbow:p.rightElbow);if(left&&weapon){g.save();g.translate(-1,62);g.rotate(p.blade);img('sword',-27,-24,54,152);g.restore()}img(left?'foreL':'foreR',left?-19:-17,-11,left?35:39,87);mark(0,0);mark(-1,62);g.restore()}
 g.save();g.translate(x,y);g.scale(flip?-k:k,k);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';img('legL',-52,-166,54,166);img('legR',2,-166,56,166);g.save();g.translate(0,-150);g.scale(1,p.breath);g.translate(0,150+p.bob);arm(1);img('torso',-60,-294,120,156);img('head',-54,-381,108,125);arm(-1);mark(0,-267);g.restore();
 // Presentation-only effects; never paint over the art at rest.
 if(action==='attack'&&p.fx>0){g.save();g.globalAlpha=p.fx*.5;g.fillStyle='#e8d6b4';g.beginPath();g.moveTo(-120,-314);g.bezierCurveTo(-48,-346,62,-290,112,-210);g.quadraticCurveTo(30,-276,-120,-314);g.fill();g.restore()}
 if(action==='skill'&&p.fx>0){g.save();g.globalAlpha=p.fx;g.strokeStyle='#e1bd76';g.lineWidth=2;g.beginPath();g.ellipse(0,-3,78,12,0,0,Math.PI*2);g.stroke();g.restore()}
 g.restore()}
return {boxes,pose,draw};
})();