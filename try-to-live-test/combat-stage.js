/* TRY TO LIVE: gameplay renderer using the original animation laboratory rig and assets.
   Loaded only inside the same-origin combat iframe. No changes to the lab. */
(function(){
 const css=document.createElement('style');css.textContent='html,body{margin:0!important;padding:0!important;width:100%;height:100%;overflow:hidden;background:#242b2e}body>header,body>nav,.ttl-nav,.ttl-battle-quick,.ttl-wardrobe,aside,.stagehead,.foot{display:none!important}body>main{display:block!important;margin:0!important;padding:0!important;max-width:none!important;width:100%!important;height:100%!important}body>main>section.panel{border:0!important;border-radius:0!important;width:100%!important;height:100%!important}body>main .stage{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;aspect-ratio:auto!important}#cv{width:100%!important;height:100%!important;image-rendering:pixelated}';document.head.append(css);
 const clone=s=>JSON.parse(JSON.stringify(s));
 let state=[],selected=null,active=null,modePve=false,clock=0,frameTime=0,events=new Map(),battleVersion=0,lastSelected=null,visualActor=null;
 const ease=p=>Math.max(0,Math.min(1,p));
 function skin(a){return a.side===1&&modePve?opponentSprites():playerSprites()}
 function ready(){return !!(playerSprites()[0]?.naturalWidth&&playerSprites()[1]?.naturalWidth&&dungeonBackground.naturalWidth&&dungeonPlatforms.slice(1).every(i=>i.naturalWidth)&&swordImg.naturalWidth&&(!modePve||opponentSprites()[0]?.naturalWidth))}
 function cast(x,y,h,v,time,art,color){
  const oldA=gripForUnarmoredActor,oldM=gripForMonsterActor;gripForUnarmoredActor=false;gripForMonsterActor=art===monsterSprites;
  try{
   const w=newWeapon(v),rig=art===monsterSprites?monsterRig[v]:null,body=art[v],cy=y-h/2,angle=w.angle*Math.PI/180,g={x:x+w.x*h,y:cy+w.y*h,size:h*w.size,c:Math.cos(angle),s:Math.sin(angle),angle},l=rig?rig.layer:layers[v],order=l.top==='A'?[1,0]:[0,1];
   const hh=h*.188*(rig?rig.handSize:+$('handSize').value), bw=h*body.naturalWidth/body.naturalHeight;
   let light=null;
   function hand(k){const im=art[2+k];if(!im?.naturalWidth)return;let p=w.attach[k]?toWorld(...w.attach[k],g):[x+(rig?rig.hands:pos[v])[k][0]*h,cy+(rig?rig.hands:pos[v])[k][1]*h];if(k===1){const q=skillPose(time,v,[(p[0]-x)/h,(p[1]-cy)/h]);p=[x+q[0]*h,cy+q[1]*h];light=p}const ww=hh*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,p[0]-ww/2,p[1]-hh/2,ww,hh)}
   function handsAt(level){for(const k of order){const depth=k===1?(v===0?2:0):l.hands[k]==='auto'?2:+l.hands[k];if(depth===level)hand(k)}}
   handsAt(0);if(body.naturalWidth){if(time>=SKILL_CONTACT)drawSkillAura(body,bw,h,x,y,color,(time-SKILL_CONTACT)/SKILL_RETURN);ctx.drawImage(body,x-bw/2,y-h,bw,h)}handsAt(1);
   ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle);ctx.drawImage(swordImg,-PIVOT[0]*g.size,-PIVOT[1]*g.size,g.size,g.size);ctx.restore();handsAt(2);
   if(light&&time>=SKILL_RAISE&&time<SKILL_CONTACT)drawSkillLight(light[0],light[1],h,color,time-SKILL_RAISE);
  }finally{gripForUnarmoredActor=oldA;gripForMonsterActor=oldM}
 }
 function ko(x,y,h,v,age,art,dir,W,H){const old=[knightSprites,knightEquipped,view,t,facing,gripForMonsterActor];try{knightSprites=art;knightEquipped=true;view=v;t=age;facing=dir;gripForMonsterActor=art===monsterSprites;drawKO(W,H,y,h,x)}finally{[knightSprites,knightEquipped,view,t,facing,gripForMonsterActor]=old}}
 function hud(a,x,y,w){
  const hh=37,xx=Math.round(x-w/2),yy=Math.round(y);ctx.save();ctx.globalAlpha=.94;ctx.fillStyle='#141619';ctx.fillRect(xx,yy,w,hh);ctx.strokeStyle=a.id===(visualActor||active)?'#f4d07d':a.id===selected?'#f2a857':'#77736c';ctx.lineWidth=1;ctx.strokeRect(xx+.5,yy+.5,w-1,hh-1);ctx.globalAlpha=1;ctx.font='bold 9px monospace';ctx.textBaseline='top';ctx.fillStyle='#eadfc6';ctx.fillText(a.id+' '+a.hp+'/'+a.maxHP,xx+4,yy+3);const bw=Math.max(14,w-31);ctx.fillStyle='#3c2225';ctx.fillRect(xx+4,yy+15,bw,5);ctx.fillStyle='#c44d4c';ctx.fillRect(xx+4,yy+15,Math.round(bw*a.hp/a.maxHP),5);
  for(let i=0;i<6;i++){ctx.fillStyle=i<a.e?'#62c4ed':'#414c56';ctx.fillRect(xx+w-19+(i%3)*5,yy+4+Math.floor(i/3)*7,3,3)}
  const fx=[];if(a.stone)fx.push('◆'+a.stone);if(a.charge)fx.push('⚡');if(Object.keys(a.buffs||{}).length)fx.push('▲');if(Object.keys(a.debuffs||{}).length)fx.push('▼');ctx.fillStyle=a.stone?'#c4b5ff':'#d2d7be';ctx.fillText(fx.join(' '),xx+4,yy+24);ctx.restore();
 }
 function frame(ts){
  clock=ts/1000;const r=cv.getBoundingClientRect(),W=r.width,H=r.height,dpr=window.devicePixelRatio||1;if(W<1||H<1){requestAnimationFrame(frame);return}
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;ctx.fillStyle='#242b2e';ctx.fillRect(0,0,W,H);
  const left=state.filter(a=>a.side===0),right=state.filter(a=>a.side===1);$('formation').value=Math.max(1,left.length)+'-'+Math.max(1,right.length);const layout=drawDungeon(W,H);
  if(!ready()){ctx.fillStyle='#eee';ctx.font='12px monospace';ctx.fillText('Đang tải sprite và chiến trường...',12,H/2);requestAnimationFrame(frame);return}
  const lh=Math.min(H*.395,layout.left.w*.8/layout.left.n*1.22),rh=Math.min(lh*.76,layout.right.w*.8/layout.right.n*1.22);
  for(const [team,place,h,v,dir] of [[right,layout.right,rh,0,-1],[left,layout.left,lh,1,1]])for(let i=0;i<team.length;i++){
   const a=team[i],x=place.slots[i],y=place.y,art=skin(a),ev=events.get(a.id),age=ev?clock-ev.start:0,koAge=ev?.koAt!=null?clock-ev.koAt:Infinity;if(a.hp<=0&&koAge>=KO_DURATION)continue;
   ctx.save();ctx.translate(x,0);ctx.scale(dir,1);ctx.translate(-x,0);
   if(a.hp<=0&&koAge>=0&&koAge<KO_DURATION)ko(x,y,h,v,koAge,art,dir,W,H);
   else{
    const strike=ev?.strike,castAge=ev?.cast?age:-1,attackAge=strike?age-(ev.cast?SKILL_DURATION:0):-1,hurtAge=ev?.hurtAt!=null?clock-ev.hurtAt:-1;
    if(castAge>=0&&castAge<SKILL_DURATION)cast(x,y,h,v,castAge,art,ev.color);
    else if(attackAge>=0&&attackAge<swordActionDuration(strike))drawOpponentHurt(x,y,h,v,attackAge,strike,art);
    else if(hurtAge>=0&&hurtAge<HURT_DURATION)drawOpponentHurt(x,y,h,v,hurtAge,null,art);
    else {const b=a.stone?0:Math.sin(clock*2.6)*.006;ctx.translate(x,y);ctx.scale(1-b*.6,1+b);ctx.translate(-x,-y);if(a.stone)ctx.filter='grayscale(1)';drawOpponentHurt(x,y,h,v,0,'idle',art);ctx.filter='none'}
   }ctx.restore();
   if(a.hp>0){if(a.id===selected){ctx.fillStyle='#f5d47b';ctx.beginPath();ctx.moveTo(x-5,y-h-9);ctx.lineTo(x+5,y-h-9);ctx.lineTo(x,y-h-2);ctx.fill()}const w=Math.max(58,Math.min(94,place.w/place.n*.91));hud(a,x,y+6,w)}
  }
  requestAnimationFrame(frame);
 }
 function sync(payload){modePve=!!payload.ai;state=clone(payload.actors);active=payload.active;selected=payload.target}
 function reset(payload){battleVersion++;events.clear();visualActor=null;sync(payload)}
 // One actor's complete animation transaction. Hit reaction always calls the
 // original drawOpponentHurt(..., null, skin), using the original timing and rig.
 async function animateOne(q,impact,getState,version){
  events.clear();visualActor=q.id;
  const start=performance.now()/1000;
  const set=(id,patch)=>events.set(id,{...(events.get(id)||{}),...patch});
  const castFlag=q.kind==='charge'||q.kind==='skill';
  const strike=q.kind==='normal'?'attack':q.kind==='heavy'||q.kind==='release'?'heavy':q.kind==='skill'&&q.p+q.s>0?'attack':null;
  const offset=castFlag?SKILL_DURATION:0;
  const contact=strike?offset+strikeContactTime(strike):castFlag?SKILL_CONTACT:0;
  const attackEnd=strike?offset+swordActionDuration(strike):castFlag?SKILL_DURATION:0;
  const hurtStart=strike&&q.target?Math.max(0,contact+HIT_REACTION_DELAY):0;
  const hurtEnd=strike&&q.target?hurtStart+HURT_DURATION:0;
  let total=Math.max(attackEnd,hurtEnd);
  const color=q.job==='Caneian Knight'?'#72b8ff':q.job==='Loss of Knight'?'#c9a1fa':'#ffd65a';
  if(strike||castFlag)set(q.id,{start,cast:castFlag,strike,color});
  if(strike&&q.target)set(q.target,{hurtAt:start+hurtStart});
  const sleepUntil=async sec=>{const ms=(start+sec-performance.now()/1000)*1000;if(ms>0)await new Promise(r=>setTimeout(r,ms))};
  await sleepUntil(contact);if(version!==battleVersion)return;
  if(impact){
   const before=new Map(state.map(a=>[a.id,a.hp]));
   impact();if(version!==battleVersion)return;sync(getState());
   // Complete the approved hit reaction before showing the broom KO.
   const koStart=Math.max(total,performance.now()/1000-start);
   let hasKO=false;
   for(const a of state)if(a.hp===0&&before.get(a.id)>0){set(a.id,{koAt:start+koStart});hasKO=true}
   if(hasKO)total=koStart+KO_DURATION;
  }
  await sleepUntil(total);if(version!==battleVersion)return;
  events.clear();visualActor=null;
 }
 async function animate(plans,impact,getState){
  const version=battleVersion;
  // A/B attacks never overlap, including tied-SPD clashes. Their mechanical
  // resolution remains atomic and is applied only during the final animation.
  for(let i=0;i<plans.length;i++){
   if(version!==battleVersion)return;
   await animateOne(plans[i],i===plans.length-1?impact:null,getState,version);
  }
  if(!plans.length&&version===battleVersion){impact();sync(getState())}
 }
 // Preserve the lab's assets and drawing routines, replace only this iframe's render loop.
 draw=frame;window.TTLCombatStage={sync,reset,animate,ready};
 cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const layout=battlefieldLayout(r.width,r.height);let best=null,dist=Infinity;for(const [side,p] of [[0,layout.left],[1,layout.right]])state.filter(a=>a.side===side).forEach((a,i)=>{if(a.hp<=0)return;const d=Math.hypot(x-p.slots[i],y-(p.y-r.height*.13));if(d<dist){best=a;dist=d}});if(best&&dist<r.height*.32)parent.postMessage({type:'ttl-select-target',id:best.id},location.origin)});
})();