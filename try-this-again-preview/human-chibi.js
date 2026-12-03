// Chibi HD: original painted raster atlas, shortened limbs, enlarged head, articulated joints.
const PaintedRig=(()=>{
const boxes={"head":[87,10,340,390],"torso":[517,17,309,399],"upperR":[978,30,194,346],"foreL":[188,443,114,296],"upperL":[558,443,184,292],"foreR":[1015,450,131,289],"legL":[158,786,144,399],"legR":[608,782,158,393],"sword":[991,772,151,423]};
const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)},mix=(a,b,t)=>a+(b-a)*t;
function pose(t,action=null,ms=0,idle=true){let w=idle?Math.sin(t*Math.PI*2/2800):0,p={bob:w*1.1,breath:1+w*.006,left:.025+w*.013,leftElbow:0,right:-.025-w*.013,rightElbow:0,blade:-.12,fx:0};if(!action)return p;p.bob=0;p.breath=1;
 if(action==='attack'){let q=clamp(ms/1050);p.left=q<.37?mix(0,2.25,smooth(q/.37)):q<.57?mix(2.25,-.85,smooth((q-.37)/.20)):mix(-.85,0,smooth((q-.57)/.43));p.leftElbow=q<.37?.42*smooth(q/.37):q<.57?mix(.42,.06,smooth((q-.37)/.2)):.06*(1-smooth((q-.57)/.43));p.blade=-.12;p.fx=q>=.43&&q<.74?Math.sin(Math.PI*(q-.43)/.31):0}
 else if(action==='skill'){let q=clamp(ms/1800),u=q<.22?smooth(q/.22):q<.78?1:1-smooth((q-.78)/.22);p.left=2.25*u;p.leftElbow=.46*u;p.blade=mix(-.12,Math.PI-p.left-p.leftElbow,u);p.fx=u*.5}
 return p}
function draw(g,atlas,x,y,k,p,opt={}){const {weapon=false,flip=false,joints=false,action=null}=opt;
 function img(id,x,y,w,h){g.drawImage(atlas,...boxes[id],x,y,w,h)}
 function mark(x,y){if(!joints)return;g.save();g.fillStyle='#7cdda9';g.strokeStyle='#203b34';g.lineWidth=1.6;g.beginPath();g.arc(x,y,3.3,0,Math.PI*2);g.fill();g.stroke();g.restore()}
 function arm(side){const left=side===-1;g.save();g.translate(left?-48:49,-174);g.rotate(left?p.left:p.right);img(left?'upperL':'upperR',left?-21:-20,-6,left?42:40,62);mark(0,0);g.translate(0,46);g.rotate(left?p.leftElbow:p.rightElbow);if(left&&weapon){g.save();g.translate(-2,46);g.rotate(p.blade);img('sword',-21,-21,42,118);g.restore()}img(left?'foreL':'foreR',left?-17:-13,-4,left?30:28,58);mark(0,0);mark(-2,46);g.restore()}
 g.save();g.translate(x,y);g.scale(flip?-k:k,k);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 img('legL',-44,-100,45,100);img('legR',-1,-100,45,100);
 g.save();g.translate(0,-92);g.scale(1,p.breath);g.translate(0,92+p.bob);
 arm(1);img('torso',-50,-195,100,116);arm(-1);img('head',-71,-304,142,141);mark(0,-169);g.restore();
 if(action==='attack'&&p.fx>0){g.save();g.globalAlpha=p.fx*.53;g.fillStyle='#e8d6b4';g.beginPath();g.moveTo(-109,-248);g.bezierCurveTo(-45,-278,60,-222,108,-138);g.quadraticCurveTo(30,-207,-109,-248);g.fill();g.restore()}
 if(action==='skill'&&p.fx>0){g.save();g.globalAlpha=p.fx;g.strokeStyle='#e1bd76';g.lineWidth=2;g.beginPath();g.ellipse(0,-3,65,10,0,0,Math.PI*2);g.stroke();g.restore()}g.restore()}
return {boxes,pose,draw};
})();