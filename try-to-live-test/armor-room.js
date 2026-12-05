// Independent equipment fitting room. Original character images are reused from the combat preview.
(function(){
const $a=id=>document.getElementById(id), root=document.querySelector('main'), room=document.createElement('main');
room.id='armorRoom';room.hidden=true;
room.innerHTML='<section class="panel"><div class="stagehead"><span>KNIGHT · SILVER ARMOR</span><span id="armorStatus">3/4 FRONT</span></div><div class="stage"><canvas id="armorCanvas" aria-label="Thử mặc giáp hiệp sĩ"></canvas></div><div class="foot">Bản thử trang bị độc lập · sprite nhân vật gốc · không ảnh hưởng chiến đấu.</div></section><aside class="panel side"><div class="group"><h2>Góc nhìn</h2><div class="row"><button data-armor-view="0" class="active">Trước 3/4</button><button data-armor-view="1">Sau 3/4</button></div><div class="row" style="margin-top:8px"><button id="armorFlip">Đổi hướng trái/phải</button></div></div><div class="group"><h2>Giáp hiệp sĩ bạc</h2><div id="armorSlots"></div><div class="row" style="margin-top:12px"><button id="armorAll">Mặc tất cả</button><button id="armorNone">Cởi tất cả</button></div></div><div class="group"><label>Thu phóng <output id="armorZoomOut">100%</output></label><input id="armorZoom" type="range" min=".55" max="1.15" step=".05" value="1"><p>Chọn từng món để mặc/cởi. Cả hai góc nhìn dùng chung trạng thái trang bị.</p></div></aside>';
root.after(room);
const style=document.createElement('style');style.textContent='#armorRoom[hidden],main[hidden]{display:none!important}.armor-tabs{display:flex;gap:8px;max-width:1400px;margin:12px auto 0;padding:0 22px}.armor-slot{display:flex;align-items:center;gap:10px;width:100%;margin:7px 0;text-align:left}.armor-slot img{width:48px;height:48px;object-fit:contain;image-rendering:pixelated;background:#161a1c;border:1px solid #495254;border-radius:4px}.armor-slot span{flex:1}.armor-slot small{white-space:nowrap}.armor-slot.active small{color:#f2d8a2}#armorCanvas{image-rendering:pixelated}';document.head.append(style);
const nav=document.createElement('nav');nav.className='armor-tabs';nav.innerHTML='<button id="tabCombat" class="active">Test chiến đấu</button><button id="tabArmor">Test mặc giáp</button>';root.before(nav);
const canvas=$a('armorCanvas'),g=canvas.getContext('2d');let v=0,dir=1;
const names=['Mũ hiệp sĩ','Giáp thân và đai','Giáp chân','Găng tay A','Găng tay B'],on=[true,true,true,true,true];
const gear=[[],[]], thumbs=[[],[]];
const C={ink:'#29252b',deep:'#393942',shade:'#55565f',mid:'#81858e',silver:'#abb0b7',light:'#d3d5d6',white:'#e9e9e5',rim:'#73737b',leather:'#51413c',strap:'#78645a'};
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function fittedSet(v){
 const body=imgs[v];if(!ready(body))return false;
 const W=body.naturalWidth,H=body.naturalHeight,gw=Math.round(W/6),gh=Math.round(H/6);
 const source=makeCanvas(W,H),sg=source.getContext('2d',{willReadFrequently:true});sg.drawImage(body,0,0);const base=sg.getImageData(0,0,W,H).data;
 const neck=v?[[0,.475],[.12,.472],[.23,.486],[.42,.499],[.64,.493],[.79,.482],[.91,.468],[1,.475]]:[[0,.46],[.10,.462],[.22,.482],[.34,.490],[.60,.493],[.68,.505],[.70,.527],[.75,.515],[.85,.481],[.94,.461],[1,.46]];
 function nY(x){for(let i=1;i<neck.length;i++)if(x<=neck[i][0]){let a=neck[i-1],b=neck[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return neck.at(-1)[1]}
 const waist=v?[[0,.825],[.5,.833],[1,.821]]:[[0,.817],[.25,.823],[.65,.831],[1,.815]];
 function waistY(x){let a=x<=waist[1][0]?waist[0]:waist[1],b=x<=waist[1][0]?waist[1]:waist[2];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}
 function knot(x,y){return !v&&y>=waistY(x)&&y<.925&&x>.24&&x<.455&&x>.27+(y-.83)*.35&&x<.45-(y-.83)*.42}
 function region(i,x,y){if(i===0)return y<nY(x)&&!(y>.445&&(x<.075||x>.94));if(i===1)return (y>=nY(x)||y>.445&&(x<.075||x>.94))&&(y<waistY(x)||knot(x,y));return y>=waistY(x)}
 function raster(draw,w=gw,h=gh){const p=makeCanvas(w,h),q=p.getContext('2d');q.imageSmoothingEnabled=false;
  const poly=(c,pts,edge=false)=>{q.beginPath();pts.forEach(([x,y],i)=>i?q.lineTo(Math.round(x*w),Math.round(y*h)):q.moveTo(Math.round(x*w),Math.round(y*h)));q.closePath();q.fillStyle=c;q.fill();if(edge){q.strokeStyle=C.ink;q.lineWidth=1.2;q.lineJoin='miter';q.stroke()}};
  const line=(c,pts,width=1)=>{q.beginPath();pts.forEach(([x,y],i)=>i?q.lineTo(Math.round(x*w),Math.round(y*h)):q.moveTo(Math.round(x*w),Math.round(y*h)));q.strokeStyle=c;q.lineWidth=width;q.lineJoin='miter';q.lineCap='butt';q.stroke()};
  const dot=(c,x,y,r=1)=>{q.fillStyle=c;q.fillRect(Math.round(x*w)-r,Math.round(y*h)-r,r*2+1,r*2+1)};
  q.fillStyle=C.deep;q.fillRect(0,0,w,h);draw(poly,line,dot,q);return p
 }
 function plate(i,draw){const low=raster(draw),out=makeCanvas(W,H),o=out.getContext('2d',{willReadFrequently:true});o.imageSmoothingEnabled=false;o.drawImage(low,0,0,W,H);const d=o.getImageData(0,0,W,H),p=d.data;
  function inside(x,y){return x>=0&&y>=0&&x<W&&y<H&&base[(y*W+x)*4+3]>100&&region(i,x/W,y/H)}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const j=(y*W+x)*4,valid=region(i,x/W,y/H);if(!valid||!base[j+3]){p[j+3]=0;continue}p[j+3]=base[j+3];
   if(!inside(x-4,y)||!inside(x+4,y)||!inside(x,y-4)||!inside(x,y+4)){p[j]=41;p[j+1]=37;p[j+2]=43}
  }o.putImageData(d,0,0);return out
 }
 const helmet=plate(0,(p,l,d)=>{
  p(C.shade,[[0,0],[1,0],[1,.52],[0,.52]]);
  if(!v){
   p(C.mid,[[.04,.16],[.18,.065],[.39,.018],[.66,.04],[.81,.12],[.92,.27],[.66,.31],[.34,.31],[.09,.37]],true);
   p(C.silver,[[.10,.17],[.25,.065],[.43,.035],[.60,.065],[.69,.15],[.67,.23],[.40,.24],[.18,.31]]);
   p(C.light,[[.15,.16],[.30,.078],[.44,.052],[.54,.085],[.33,.12],[.20,.21]]);
   p(C.white,[[.27,.085],[.43,.045],[.48,.06],[.35,.085],[.22,.145]]);
   p(C.shade,[[.65,.055],[.79,.10],[.88,.17],[.91,.28],[.70,.28],[.72,.18]],true);
   p(C.silver,[[.08,.29],[.18,.26],[.32,.27],[.53,.25],[.70,.23],[.91,.27],[.95,.32],[.76,.35],[.55,.32],[.35,.35],[.16,.36]],true);
   p(C.ink,[[.32,.32],[.52,.30],[.70,.29],[.93,.31],[.91,.35],[.70,.35],[.52,.34],[.35,.37]]);
   p(C.silver,[[.31,.36],[.51,.35],[.70,.36],[.94,.33],[.93,.43],[.70,.517],[.52,.48],[.35,.45]],true);
   p(C.light,[[.49,.36],[.70,.37],[.92,.34],[.91,.40],[.70,.49],[.62,.46],[.63,.39]]);
   p(C.shade,[[.31,.36],[.38,.36],[.40,.44],[.54,.48],[.70,.51],[.51,.48],[.34,.45]],false);
   for(let i=0;i<5;i++){let x=.44+i*.083,y=.365+(i<3?i*.004:-(i-2)*.006);p(C.ink,[[x,y],[x+.035,y-.004],[x+.030,y+.057],[x+.008,y+.065]])}
   p(C.mid,[[.08,.34],[.27,.32],[.33,.37],[.30,.44],[.18,.48],[.07,.46]],true);
   p(C.light,[[.12,.35],[.22,.33],[.26,.35],[.23,.39],[.14,.40]],true);
   l(C.light,[[.17,.27],[.32,.27],[.52,.25],[.70,.23],[.89,.27]],1);
   l(C.white,[[.71,.36],[.91,.33]],1);
   d(C.rim,.23,.37,1);
  }else{
   p(C.mid,[[.05,.18],[.20,.065],[.41,.018],[.64,.04],[.82,.12],[.92,.25],[.90,.43],[.72,.49],[.28,.49],[.07,.43]],true);
   p(C.silver,[[.09,.20],[.22,.08],[.41,.045],[.55,.055],[.63,.12],[.57,.26],[.43,.36],[.24,.39],[.11,.32]]);
   p(C.light,[[.13,.19],[.24,.10],[.41,.06],[.50,.075],[.39,.11],[.26,.20],[.17,.28]]);
   p(C.shade,[[.65,.045],[.82,.12],[.91,.24],[.90,.43],[.73,.47],[.64,.36],[.72,.22]],true);
   p(C.silver,[[.64,.06],[.70,.09],[.77,.19],[.73,.30],[.64,.37],[.59,.35],[.67,.22],[.68,.14]],true);
   p(C.mid,[[.06,.36],[.22,.39],[.43,.42],[.65,.40],[.91,.34],[.94,.42],[.72,.48],[.30,.49],[.08,.45]],true);
   p(C.light,[[.11,.40],[.30,.44],[.48,.45],[.71,.42],[.91,.37],[.91,.405],[.71,.46],[.31,.475],[.11,.44]]);
   l(C.deep,[[.13,.32],[.27,.38],[.43,.39],[.56,.35]],1.5);l(C.white,[[.16,.38],[.30,.42],[.47,.43]],1);d(C.ink,.20,.43,1);d(C.ink,.76,.43,1);
  }
  l(C.shade,[[.25,.15],[.29,.18],[.27,.20]],1);l(C.light,[[.28,.20],[.31,.21]],1);
 });
 const torso=plate(1,(p,l,d)=>{
  p(C.shade,[[0,.44],[1,.44],[1,.85],[0,.85]]);
  p(C.mid,[[.06,.51],[.27,.49],[.50,.53],[.71,.50],[.94,.49],[.94,.72],[.72,.76],[.30,.76],[.08,.70]],true);
  if(!v){
   p(C.silver,[[.20,.52],[.44,.55],[.67,.55],[.86,.51],[.87,.65],[.70,.73],[.47,.74],[.24,.69]],true);
   p(C.light,[[.24,.54],[.43,.57],[.67,.56],[.77,.54],[.72,.63],[.54,.69],[.31,.66]]);
   p(C.white,[[.28,.56],[.43,.58],[.57,.58],[.49,.60],[.31,.59]]);
   p(C.mid,[[.70,.56],[.88,.52],[.88,.66],[.71,.73],[.49,.74],[.55,.70],[.73,.66]]);
   l(C.rim,[[.48,.58],[.48,.67],[.50,.72]],1);
   p(C.deep,[[.45,.61],[.48,.61],[.48,.59],[.51,.59],[.51,.61],[.54,.61],[.54,.625],[.51,.625],[.51,.67],[.48,.67],[.48,.625],[.45,.625]]);
  }else{
   p(C.silver,[[.20,.53],[.48,.55],[.77,.52],[.87,.56],[.81,.68],[.50,.74],[.18,.69]],true);
   p(C.light,[[.23,.54],[.48,.57],[.75,.54],[.72,.60],[.50,.66],[.25,.62]]);
   p(C.mid,[[.18,.64],[.50,.69],[.82,.62],[.81,.70],[.50,.74],[.18,.70]]);
   l(C.deep,[[.50,.55],[.50,.73]],1.4);l(C.white,[[.48,.57],[.48,.66]],1);
  }
  // Pauldrons are part of the short torso, never separate human-length arms.
  p(C.silver,[[.01,.49],[.12,.475],[.27,.51],[.24,.58],[.10,.59],[.02,.55]],true);
  p(C.light,[[.03,.50],[.12,.485],[.23,.52],[.20,.54],[.10,.55]]);
  p(C.mid,[[.02,.55],[.10,.57],[.24,.55],[.23,.60],[.11,.62],[.03,.59]],true);
  p(C.mid,[[.76,.51],[.92,.475],[1,.50],[.97,.58],[.84,.60],[.76,.56]],true);
  p(C.light,[[.79,.52],[.92,.49],[.98,.51],[.93,.54],[.84,.55]]);
  p(C.silver,[[.08,.695],[.30,.72],[.51,.75],[.71,.72],[.93,.69],[.92,.74],[.72,.78],[.50,.80],[.27,.77],[.08,.75]],true);
  l(C.light,[[.11,.71],[.32,.735],[.51,.76],[.72,.735],[.90,.71]],1);
  p(C.leather,[[.04,.755],[.28,.775],[.50,.787],[.76,.775],[.97,.749],[.97,.805],[.73,.827],[.49,.836],[.24,.824],[.04,.806]],true);
  l(C.strap,[[.07,.768],[.27,.79],[.51,.801],[.74,.79],[.94,.765]],1.5);
  if(!v){p(C.silver,[[.48,.774],[.61,.775],[.61,.83],[.48,.831]],true);p(C.deep,[[.51,.789],[.58,.789],[.58,.816],[.51,.816]]);p(C.mid,[[.24,.81],[.45,.81],[.43,.89],[.36,.925],[.28,.90]],true);p(C.silver,[[.27,.82],[.42,.82],[.39,.88],[.34,.90],[.29,.88]]);}
  else{d(C.rim,.19,.795,1);d(C.rim,.80,.793,1)}
 });
 const legs=plate(2,(p,l,d)=>{
  p(C.deep,[[0,.80],[1,.80],[1,1],[0,1]]);
  const split=v?.435:.56;
  for(const [lo,hi] of [[.075,split],[split,.925]]){
   const mid=(lo+hi)/2;
   p(C.mid,[[lo,.82],[hi,.82],[hi-.015,.90],[mid+.12,.95],[mid-.12,.95],[lo+.025,.90]],true);
   p(C.silver,[[lo+.035,.835],[hi-.035,.835],[hi-.06,.89],[mid+.065,.925],[mid-.07,.925],[lo+.045,.89]]);
   p(C.light,[[lo+.05,.843],[hi-.05,.843],[hi-.075,.862],[mid-.04,.874],[lo+.06,.867]]);
   l(C.shade,[[mid+.05,.865],[mid+.075,.898],[mid+.045,.922]],1);
   p(C.mid,[[lo+.025,.91],[hi-.025,.91],[hi-.05,.954],[mid+.13,.966],[mid-.13,.966],[lo+.05,.95]],true);
   p(C.light,[[lo+.06,.921],[hi-.055,.921],[hi-.065,.939],[lo+.08,.944]]);
   p(C.silver,[[lo+.06,.95],[hi-.05,.95],[hi-.04,.997],[lo+.07,.997]],true);
   l(C.white,[[lo+.09,.965],[hi-.08,.965]],1);
  }
 });
 function gauntlet(k){const im=imgs[k+2];if(!ready(im))return null;const w=im.naturalWidth,h=im.naturalHeight,small=raster((p,l,d)=>{
   p(C.mid,[[0,0],[1,0],[1,1],[0,1]]);p(C.silver,[[.10,.12],[.60,.06],[.83,.22],[.75,.52],[.43,.66],[.12,.48]],true);p(C.light,[[.16,.16],[.56,.09],[.69,.19],[.40,.31],[.18,.30]]);p(C.shade,[[.12,.57],[.43,.66],[.76,.52],[.94,.40],[.90,.81],[.63,.95],[.25,.93]],true);l(C.silver,[[.20,.69],[.43,.75],[.75,.64]],1);l(C.white,[[.19,.18],[.43,.11]],1);
  },Math.round(w/6),Math.round(h/6));const out=makeCanvas(w,h),q=out.getContext('2d',{willReadFrequently:true});q.imageSmoothingEnabled=false;q.drawImage(small,0,0,w,h);q.globalCompositeOperation='destination-in';q.drawImage(im,0,0);q.globalCompositeOperation='source-over';return out}
 gear[v]=[helmet,torso,legs,gauntlet(0),gauntlet(1)];
 thumbs[v]=gear[v].map(im=>{if(!im)return '';const q=im.getContext('2d'),d=q.getImageData(0,0,im.width,im.height).data;let x0=im.width,y0=im.height,x1=0,y1=0;for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(d[(y*im.width+x)*4+3]>100){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)}if(x1<x0)return '';const t=makeCanvas(x1-x0+1,y1-y0+1);t.getContext('2d').drawImage(im,x0,y0,t.width,t.height,0,0,t.width,t.height);return t.toDataURL()});
 return true
}
function prepare(){if(gear[0].length&&gear[1].length)return;if(imgs.every(ready)){fittedSet(0);fittedSet(1);refresh();render()}}
function tabs(isArmor){root.hidden=isArmor;room.hidden=!isArmor;$a('tabCombat').classList.toggle('active',!isArmor);$a('tabArmor').classList.toggle('active',isArmor);if(isArmor){refresh();requestAnimationFrame(render)}}
$a('tabCombat').onclick=()=>tabs(false);$a('tabArmor').onclick=()=>tabs(true);
function refresh(){const list=$a('armorSlots');list.replaceChildren();names.forEach((name,i)=>{const b=document.createElement('button');b.className='armor-slot'+(on[i]?' active':'');b.setAttribute('aria-pressed',String(on[i]));const im=document.createElement('img');im.src=thumbs[v][i]||'';im.alt='';const label=document.createElement('span');label.textContent=name;const st=document.createElement('small');st.textContent=on[i]?'Đang mặc':'Chưa mặc';b.append(im,label,st);b.onclick=()=>{on[i]=!on[i];refresh();render()};list.append(b)});$a('armorStatus').textContent=(v?'3/4 BACK':'3/4 FRONT')+' · '+on.filter(Boolean).length+'/5';}
room.querySelectorAll('[data-armor-view]').forEach(b=>b.onclick=()=>{v=Number(b.dataset.armorView);room.querySelectorAll('[data-armor-view]').forEach(c=>c.classList.toggle('active',c===b));refresh();render()});
$a('armorFlip').onclick=()=>{dir=-dir;render()};$a('armorAll').onclick=()=>{on.fill(true);refresh();render()};$a('armorNone').onclick=()=>{on.fill(false);refresh();render()};$a('armorZoom').oninput=()=>{$a('armorZoomOut').textContent=Math.round(Number($a('armorZoom').value)*100)+'%';render()};
function ready(im){return im&&im.complete&&im.naturalWidth>0}
function render(){if(room.hidden)return;const r=canvas.getBoundingClientRect(),W=r.width,H=r.height;if(!W||!H)return;const d=devicePixelRatio||1;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);g.setTransform(d,0,0,d,0,0);g.imageSmoothingEnabled=false;g.fillStyle='#242b2e';g.fillRect(0,0,W,H);const body=imgs[v];if(!ready(body))return;const h=Math.min(H*.74,W*.74)*Number($a('armorZoom').value),w=h*body.naturalWidth/body.naturalHeight,cx=W/2,y=(H-h)/2;
g.fillStyle='#0005';g.beginPath();g.ellipse(cx,y+h+6,w*.48,h*.022,0,0,Math.PI*2);g.fill();g.save();g.translate(cx,0);g.scale(dir,1);g.translate(-cx,0);
// Always keep the unmodified body as a base. Full-frame masks replace only their fitted regions.
g.drawImage(body,cx-w/2,y,w,h);
for(const i of [2,1,0])if(on[i]&&gear[v][i])g.drawImage(gear[v][i],cx-w/2,y,w,h);
// Keep the existing belt knot in front when only legs are equipped (its source pixels belong to the torso).
if(v===0&&on[2]&&!on[1]){g.save();g.beginPath();g.moveTo(cx-w*.23,y+h*.817);g.lineTo(cx-w*.05,y+h*.817);g.lineTo(cx-w*.09,y+h*.90);g.lineTo(cx-w*.13,y+h*.925);g.lineTo(cx-w*.20,y+h*.91);g.closePath();g.clip();g.drawImage(body,cx-w/2,y,w,h);g.restore()}
const handH=h*.188*DEFAULT_HAND_SIZE;for(let k=0;k<2;k++){const im=on[3+k]&&gear[v][3+k]?gear[v][3+k]:imgs[k+2];if(!im||(!im.getContext&&!ready(im)))continue;const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,px=defaults[v][k][0]*h,py=(.5+defaults[v][k][1])*h;const hw=handH*iw/ih;g.drawImage(im,cx+px-hw/2,y+py-handH/2,hw,handH)}
g.restore();}
new ResizeObserver(render).observe(canvas);for(const im of imgs)im.addEventListener('load',prepare);prepare();refresh();
})();
