// Complete outfit swap. The four original sprites are cropped without resampling.
(async function(){
 const button=$('knightEquip'),note=$('knightEquipNote'),stage=cv.closest('.stage');
 const sheet=new Image();sheet.src=KNIGHT_SHEET_URI;
 const boxes=[[130,73,580,824],[635,73,1063,829],[1177,648,1292,759],[1337,648,1454,759]];
 try{
  await sheet.decode();
  if(sheet.naturalWidth!==1659||sheet.naturalHeight!==948)throw Error('Unexpected sheet dimensions');
  const loaded=await Promise.all(boxes.map(async ([x0,y0,x1,y1])=>{
   const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;
   const g=c.getContext('2d');g.imageSmoothingEnabled=false;
   g.drawImage(sheet,x0,y0,c.width,c.height,0,0,c.width,c.height);
   const im=new Image();im.src=c.toDataURL('image/png');await im.decode();return im;
  }));
  knightSprites=loaded;
 }catch(e){note.textContent='Không đọc được ảnh giáp. '+e.message;return;}
 const curtain=document.createElement('div');curtain.className='knight-curtain';curtain.hidden=true;curtain.setAttribute('aria-hidden','true');
 const left=document.createElement('div'),right=document.createElement('div');left.className='curtain-left';right.className='curtain-right';curtain.append(left,right);stage.append(curtain);
 let busy=false;
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 function placeCurtain(){
  const W=stage.clientWidth,H=stage.clientHeight;
  // Cover the active player and their sword rather than the entire opposing formation.
  const h=geom?.h||H*.5,cx=geom?.cx||W*.5,cy=geom?.cy||H*.5;
  const x0=Math.max(0,cx-h*.92),x1=Math.min(W,cx+h*.92);
  const y0=Math.max(0,cy-h*.68),y1=Math.min(H,cy+h*.62);
  Object.assign(curtain.style,{left:x0+'px',top:y0+'px',width:(x1-x0)+'px',height:(y1-y0)+'px'});
 }
 async function animateCurtain(close){
  const ends=close?0:1;
  if(typeof left.animate!=='function'){
   curtain.classList.toggle('closed',close);await sleep(260);return;
  }
  const opts={duration:260,easing:'cubic-bezier(.45,0,.25,1)',fill:'forwards'};
  const animations=[left.animate([{transform:close?'translateX(-101%)':'translateX(0%)'},{transform:close?'translateX(0%)':'translateX(-101%)'}],opts),right.animate([{transform:close?'translateX(101%)':'translateX(0%)'},{transform:close?'translateX(0%)':'translateX(101%)'}],opts)];
  await Promise.all(animations.map(a=>a.finished));curtain.classList.toggle('closed',close);animations.forEach(a=>a.cancel());
 }
 button.disabled=false;note.textContent='Mặc/cởi cả bộ • rèm giữ kín 0,5 giây.';
 button.onclick=async ()=>{
  if(busy||!knightSprites)return;busy=true;button.disabled=true;
  // Finish a previous action before dressing; keep the current view, facing, zoom and hand offsets.
  if(mode==='attack'||mode==='heavy'||mode==='ko'){weapons[view]=newWeapon(view);updateWeapon();}
  setMode('idle');playing=true;update();
  placeCurtain();curtain.hidden=false;
  try{
   await animateCurtain(true);
   knightEquipped=!knightEquipped;
   button.textContent=knightEquipped?'Cởi giáp':'Mặc giáp Knight';
   button.classList.toggle('active',knightEquipped);
   button.setAttribute('aria-pressed',String(knightEquipped));
   await sleep(500);
   await animateCurtain(false);
  }finally{curtain.hidden=true;curtain.classList.remove('closed');busy=false;button.disabled=false;}
 };
})();