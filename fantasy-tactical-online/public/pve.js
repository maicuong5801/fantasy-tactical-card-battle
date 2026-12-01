(()=>{
'use strict';
const $=id=>document.getElementById(id),socket=io();
let kind='dungeon',code=null,playerId=null,battle=null,players=[],selected=[],claimed=false,claimedReward=null,submitted=false,actionPending=false,targets={},hostSocketId=null,lastVisualLogLength=0,lastBattleId=null,visualHp=new Map();
const cards=[['ATK','Tấn công','atk'],['DEF','Phòng thủ','def'],['SKILL','Kỹ năng','skill'],['LOCK','Khóa kỹ năng','lock']];
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function open(kindValue){clearEntrance();window.GameAudio?.setBattleMode(false);if(!socket.connected)socket.connect();kind=kindValue;code=null;playerId=null;battle=null;selected=[];targets={};submitted=false;actionPending=false;claimed=false;claimedReward=null;$('combatScreen').classList.add('hidden');$('pveScreen').classList.remove('hidden');$('pveSetup').classList.remove('hidden');$('pveBattle').classList.add('hidden');$('pveTitle').textContent=kind==='dungeon'?'Hầm ngục':'Đánh Boss';$('pveSubtitle').textContent='Chơi đơn hoặc tạo phòng cùng đồng đội · Tối đa 3 người';$('pveFloor').disabled=kind!=='dungeon';}
$('openDungeonBtn')?.addEventListener('click',()=>open('dungeon'));
$('openBossBtn')?.addEventListener('click',()=>open('boss'));
$('pveBackBtn')?.addEventListener('click',()=>{window.GameAudio?.setBattleMode(false);$('pveScreen').classList.add('hidden');$('combatScreen').classList.remove('hidden')});
function clearEntrance(){window.FTCB_SYNC_BATTLE_ENTRY?.($('pveEnemyGrid'),$('pvePartyGrid'),null);}
function rpc(event,payload){return new Promise((resolve,reject)=>socket.emit(event,payload,r=>r?.ok?resolve(r):reject(new Error(r?.error||'Lỗi máy chủ'))));}
function identity(){const l=window.FTCB_GET_BATTLE_LOADOUT?.()||{};return {name:$('pveName')?.value.trim()||window.FTCB_ACCOUNT_USERNAME||'Người chơi',warriorName:l.name||window.FTCB_WARRIOR_NAME||'Chiến binh',loadout:l};}
async function start(mode){try{const who=identity();const r=await rpc('pve:create',{kind,floor:Number($('pveFloor').value),...who});code=r.code;playerId=r.playerId;claimed=false;toast('Đã tạo chiến trường PvE. Mã phòng: '+code);}catch(e){toast(e.message)}}
$('pveSoloBtn').onclick=()=>start('solo');
$('pveCreateBtn').onclick=()=>start('party');
$('pveJoinBtn').onclick=async()=>{try{const r=await rpc('pve:join',{code:$('pveRoomCode').value.trim().toUpperCase(),...identity()});code=r.code;playerId=r.playerId;}catch(e){toast(e.message)}};
$('pveRoomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,6));
socket.on('pve:state',data=>{if(playerId&&data.playerId!==playerId)return;code=data.code;kind=data.kind;if(lastBattleId!==data.battle.id){lastBattleId=data.battle.id;visualBatchCount=0;visualBusy=false;visualQueue=Promise.resolve();lastVisualLogLength=0;visualHp.clear();}battle=data.battle;window.GameAudio?.setBattleMode(battle?.status==='active');playerId=data.playerId;players=data.players||[];submitted=!!data.submitted;hostSocketId=data.hostSocketId;const log=battle.log||[],events=log.slice(lastVisualLogLength);if(actionPending&&log.length>lastVisualLogLength)actionPending=false;lastVisualLogLength=log.length;prepareVisualEvents(events);render();queueVisualEvents(events);});
function avatarMarkup(m){
 const gear=m.character.gear||{},race=safe(m.character.race||'human');
 const overlays=[['head','helmet'],['body','armor'],['legs','boots']].map(([slot,type])=>gear[slot]?'<use href="/assets/equipment-overlay.svg#'+type+'"></use>':'').join('');
 const weapon=(gear.hand||gear.weapon)?'<use href="/assets/pixel-art.svg#weapon" x="17" y="63" width="48" height="48" transform="rotate(-53 25 105)"></use>':'';
 return '<svg class="race-sprite" viewBox="0 0 128 128" role="img" aria-label="'+safe(m.character.name||m.name)+'"><use href="/assets/pixel-art.svg#'+race+'"></use>'+overlays+weapon+'</svg>';
}
const VISUAL_MS=1300;
let visualQueue=Promise.resolve(),visualBusy=false,visualBatchCount=0;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms));
function fighterById(id){if(!id)return null;return Array.from($('pveScreen').querySelectorAll('[data-player-id],[data-pve-enemy-id]')).find(el=>el.dataset.playerId===String(id)||el.dataset.pveEnemyId===String(id))||null;}
function fighterHp(el,hp){
 if(!el||!Number.isFinite(Number(hp)))return;const value=Math.max(0,Number(hp)),max=Number(el.dataset.maxHp||0),pct=max?Math.max(0,Math.min(100,value/max*100)):0;
 const label=el.querySelector('.fighter-hp-label b'),fill=el.querySelector('.fighter-hp-track span'),stats=el.querySelector('.stats span:first-child b');
 if(label)label.textContent=value+'/'+max;if(stats)stats.textContent=value+'/'+max;if(fill)fill.style.width=pct+'%';el.classList.toggle('dead',value===0);
}
function damageNumber(el,damage){
 if(!el||!Number.isFinite(Number(damage))||Number(damage)<=0)return;const art=el.querySelector('.character-art');if(!art)return;
 const pop=document.createElement('span');pop.className='damage-number '+(el.dataset.pveEnemyId?'damage-number-enemy':'damage-number-own');pop.textContent='-'+damage;pop.setAttribute('aria-hidden','true');art.appendChild(pop);setTimeout(()=>pop.remove(),1050);pop.addEventListener('animationend',()=>pop.remove(),{once:true});
}
function enemyMarkup(e){
 const shownHp=visualHp.has(String(e.id))?visualHp.get(String(e.id)):e.hp,pct=Math.max(0,shownHp/e.maxHp*100),elite=e.kind==='elite';
 const sprite=e.kind==='boss'?'<img class="race-sprite pve-enemy-sprite" src="/assets/fire-dragon-three-heads.svg" alt="Hỏa Long Tam Thủ">':'<img class="race-sprite pve-enemy-sprite" src="/assets/scarecrow.svg" alt="Bù nhìn">';
  const nameplate=e.kind==='boss'?'<div class="fighter-hp-panel"><div class="fighter-hp-label">HP <b>'+shownHp+'/'+e.maxHp+'</b></div><div class="fighter-hp-track"><span style="width:'+pct+'%"></span></div></div><div class="fighter-name">'+safe(e.name)+'</div>':'<div class="fighter-info-panel"><div class="fighter-name">'+safe(e.name)+'</div><div class="fighter-hp-panel"><div class="fighter-hp-label">HP <b>'+shownHp+'/'+e.maxHp+'</b></div><div class="fighter-hp-track"><span style="width:'+pct+'%"></span></div></div><div class="fighter-stats-row"><div class="fighter-stat atk-stat"><span>ATK</span><b>'+e.atk+'</b></div><div class="fighter-stat spd-stat"><span>SPD</span><b>'+e.spd+'</b></div></div></div>';
  const statsMarkup=e.kind==='boss'?'<div class="stats"><span>HP <b>'+shownHp+'/'+e.maxHp+'</b></span><span>SPD <b>'+e.spd+'</b></span><span>ATK <b>'+e.atk+'</b></span></div>':'';
 return '<article class="fighter character-card pve-enemy-fighter '+(elite?'elite ':'')+(shownHp<=0?'dead':'')+'" data-pve-enemy-id="'+safe(e.id)+'" data-max-hp="'+e.maxHp+'"><div class="character-art">'+sprite+'<span class="battle-shield" aria-hidden="true"></span><span class="battle-slash" aria-hidden="true"></span><span class="battle-sparks" aria-hidden="true"></span></div>'+nameplate+'<div class="muted fighter-owner">'+(elite?'TINH ANH':e.kind==='boss'?'BOSS':'QUÁI VẬT')+'</div><div class="race-name">'+(e.kind==='boss'?'GIAI ĐOẠN '+e.phase:'SPD '+e.spd+' · ATK '+e.atk)+'</div>'+statsMarkup+'<div class="hp-track"><div class="hp-fill" style="width:'+pct+'%"></div></div><div class="hp-text"><span>'+(shownHp>0?'CÒN SỐNG':'ĐÃ BỊ HẠ')+'</span></div></article>';
}
function memberMarkup(m){
 const c=m.character,shownHp=visualHp.has(String(m.id))?visualHp.get(String(m.id)):c.hp,pct=Math.max(0,shownHp/c.maxHp*100);
 const names={human:'Nhân tộc',dwarf:'Người lùn',elf:'Tinh linh',dark_elf:'Hắc tinh linh',orc:'Orc',demon:'Ma tộc',dragon:'Long tộc',merfolk:'Thủy tộc'};
  return '<article class="fighter character-card pve-member-fighter '+(shownHp<=0?'dead':'')+' '+(m.id===playerId?'self':'')+'" data-player-id="'+safe(m.id)+'" data-max-hp="'+c.maxHp+'"><div class="character-art">'+avatarMarkup(m)+'<span class="card-ribbon">'+safe(names[c.race]||c.race)+'</span><span class="battle-shield" aria-hidden="true"></span><span class="battle-slash" aria-hidden="true"></span><span class="battle-sparks" aria-hidden="true"></span></div><div class="fighter-info-panel"><div class="fighter-name">'+safe(c.name||'Chiến binh')+'</div><div class="fighter-hp-panel"><div class="fighter-hp-label">HP <b>'+shownHp+'/'+c.maxHp+'</b></div><div class="fighter-hp-track"><span style="width:'+pct+'%"></span></div></div><div class="fighter-stats-row"><div class="fighter-stat atk-stat"><span>ATK</span><b>'+c.atk+'</b></div><div class="fighter-stat spd-stat"><span>SPD</span><b>'+c.spd+'</b></div></div></div><div class="muted fighter-owner">'+safe(m.name)+(m.id===playerId?' (bạn)':'')+'</div><div class="race-name" data-skill-area>'+safe(names[c.race]||c.race)+' · Kỹ năng chủng tộc</div><div class="hp-track"><div class="hp-fill" style="width:'+pct+'%"></div></div><div class="hp-text"><span>'+(shownHp>0?'CÒN SỐNG':'ĐÃ BỊ LOẠI')+'</span><span>GÂY '+m.damageDealt+' ST</span></div></article>';
}
function prepareVisualEvents(events){
 if(!events.length)return;
 const hp=new Map();battle.members.forEach(m=>hp.set(String(m.id),{value:m.character.hp,max:m.character.maxHp}));battle.enemies.forEach(e=>hp.set(String(e.id),{value:e.hp,max:e.maxHp}));
 for(let i=events.length-1;i>=0;i--){const ev=events[i],id=String(ev.target||'');if(!id||!hp.has(id))continue;const cur=hp.get(id),d=Number(ev.damage||0),h=Number(ev.amount||0);if(Number.isFinite(ev.hpBefore)&&Number.isFinite(ev.hpAfter)){ev._hpBefore=ev.hpBefore;ev._hpAfter=ev.hpAfter;cur.value=ev.hpBefore;}else if(d>0){ev._hpAfter=cur.value;ev._hpBefore=Math.min(cur.max,cur.value+d);cur.value=ev._hpBefore;}else if(ev.type==='HEAL'&&h>0){ev._hpAfter=cur.value;ev._hpBefore=Math.max(0,cur.value-h);cur.value=ev._hpBefore;}}
 for(const ev of events){const id=String(ev.target||'');if(id&&!visualHp.has(id)&&Number.isFinite(ev._hpBefore))visualHp.set(id,ev._hpBefore);}
}
function queueVisualEvents(events){
 if(!events.length)return;
 const batchBattle=battle.id;visualBatchCount++;visualBusy=true;$('pveResultPanel').classList.add('hidden');syncCommandMenu();renderActions();$('pveSubmitBtn').disabled=true;$('pveClaimBtn').disabled=true;$('pveNextFloorBtn').disabled=true;
 visualQueue=visualQueue.then(async()=>{
  for(const [index,ev] of events.entries()){
   if(battle?.id!==batchBattle)return;
   const source=fighterById(ev.source),target=fighterById(ev.target),art=target?.querySelector('.character-art'),sourceArt=source?.querySelector('.character-art'),targetId=String(ev.target||'');
   if(ev.type!=='AOE'&&target&&Number.isFinite(ev._hpBefore)){visualHp.set(targetId,ev._hpBefore);fighterHp(target,ev._hpBefore);}
   if(['REFLECT','RECOIL'].includes(ev.type)&&target){
    window.GameAudio?.play('punch');
    target.classList.remove('fx-hit');void target.offsetWidth;target.classList.add('fx-hit');
    await wait(150);if(ev._hpAfter!==undefined){if(battle?.id!==batchBattle)return;visualHp.set(targetId,ev._hpAfter);fighterHp(target,ev._hpAfter);}damageNumber(target,ev.damage||0);
    await wait(260);target.classList.remove('fx-hit');continue;
   }
   if(ev.type==='AOE'&&target){
    if(events[index-1]?.type==='AOE'&&events[index-1].source===ev.source)continue;
    const hits=[];
    for(let i=index;i<events.length&&events[i].type==='AOE'&&events[i].source===ev.source;i++)hits.push(events[i]);
    for(const hit of hits){
     const victim=fighterById(hit.target);
     if(hit.damage>0)victim?.classList.add('fx-hit');
     visualHp.set(String(hit.target),hit._hpAfter);fighterHp(victim,hit._hpAfter);damageNumber(victim,hit.damage);
    }
    await wait(VISUAL_MS);
    for(const hit of hits)fighterById(hit.target)?.classList.remove('fx-hit');
    continue;
   }
   if(ev.type==='ATK'&&target){
    if(art){art.classList.remove('guard-active','fx-normal-slash','fx-blocked-slash');void art.offsetWidth;if(ev.blockedByDef)art.classList.add('guard-active','fx-blocked-slash');else art.classList.add('fx-normal-slash');}
    const impact=VISUAL_MS*(ev.blockedByDef?0.25:0.5);await wait(impact);if(battle?.id!==batchBattle)return;window.GameAudio?.play(ev.blockedByDef?'clang':'atk');if(ev.damage>0)target.classList.add('fx-hit');if(ev._hpAfter!==undefined){if(battle?.id!==batchBattle)return;visualHp.set(targetId,ev._hpAfter);fighterHp(target,ev._hpAfter);}damageNumber(target,ev.damage||0);
    await wait(VISUAL_MS-impact);if(art)art.classList.remove('guard-active','fx-normal-slash','fx-blocked-slash');target.classList.remove('fx-hit');continue;
   }
   if(ev.type==='HEAL'){const healed=target||source,healedId=String(healed?.dataset.playerId||healed?.dataset.pveEnemyId||'');window.GameAudio?.play('skill');if(source)source.classList.add('fx-skill');await wait(850);if(ev._hpAfter!==undefined){if(battle?.id!==batchBattle)return;visualHp.set(healedId,ev._hpAfter);fighterHp(healed,ev._hpAfter);}if(source)source.classList.remove('fx-skill');continue;}
   if(ev.type==='SKILL'){if(!ev.blocked&&events[index-1]?.type==='HEAL'&&events[index-1].source===ev.source)continue;const cls=ev.blocked?'fx-skill-blocked':'fx-skill';window.GameAudio?.play(ev.blocked?'blocked':'skill');if(source){source.classList.remove('fx-skill','fx-skill-blocked');void source.offsetWidth;source.classList.add(cls);const sprite=source.querySelector('.character-art>.race-sprite');if(sprite){sprite.style.animation='none';void sprite.offsetWidth;sprite.style.animation='';}}await wait(VISUAL_MS);if(source)source.classList.remove(cls);continue;}
   if(ev.type==='DEF'){window.GameAudio?.play('def');if(sourceArt){sourceArt.classList.remove('guard-active');void sourceArt.offsetWidth;sourceArt.classList.add('guard-active');}await wait(VISUAL_MS);if(sourceArt)sourceArt.classList.remove('guard-active');continue;}
   if(ev.type==='LOCK'){window.GameAudio?.play('lock');if(source){source.classList.remove('fx-lock-cast');void source.offsetWidth;source.classList.add('fx-lock-cast');}await wait(VISUAL_MS);if(source)source.classList.remove('fx-lock-cast');}
  }
 }).catch(error=>console.error('PvE animation',error)).then(()=>{if(battle?.id!==batchBattle)return;visualBatchCount=Math.max(0,visualBatchCount-1);visualBusy=visualBatchCount>0;$('pveClaimBtn').disabled=false;$('pveNextFloorBtn').disabled=false;syncCommandMenu();if(!visualBusy){visualHp.clear();render();}});
}
function render(){
 if(!battle)return;$('pveSetup').classList.add('hidden');$('pveBattle').classList.remove('hidden');
 $('pveRoomLabel').textContent=(kind==='dungeon'?'HẦM NGỤC · TẦNG '+battle.floor:'HỎA LONG TAM THỦ')+' · PHÒNG '+code;$('pveRoundLabel').textContent='VÒNG '+battle.round;
 $('pveEnemyGrid').className='fighter-grid fighters-'+Math.max(1,Math.min(3,battle.enemies.length));$('pvePartyGrid').className='fighter-grid fighters-'+Math.max(1,Math.min(3,battle.members.length));
 if(!visualBusy){$('pveEnemyGrid').innerHTML=battle.enemies.map(enemyMarkup).join('');$('pvePartyGrid').innerHTML=battle.members.map(memberMarkup).join('');}
 window.FTCB_SYNC_BATTLE_ENTRY?.($('pveEnemyGrid'),$('pvePartyGrid'),battle.status==='active'?[code,kind,battle.floor,battle.enemies.map(e=>e.id).join(',')].join(':'):null);
 const finished=battle.status==='finished';syncCommandMenu();$('pveResultPanel').classList.toggle('hidden',!finished||visualBusy);
 if(finished){const own=battle.members.find(x=>x.id===playerId);if(own?.character?.effects?.tax&&window.FTCB_APPLY_BATTLE_TAX){const paid=window.FTCB_APPLY_BATTLE_TAX(battle.id);if(paid>0)toast('Hiệu ứng trang bị: đã trừ '+paid+' vàng sau trận đấu.');}const mine=battle.reward?.players?.find(x=>x.playerId===playerId);$('pveResultTitle').textContent=battle.enemies.every(e=>!e.alive)?'CHIẾN THẮNG':'TRẬN ĐẤU KẾT THÚC';$('pveResultText').textContent=kind==='boss'?'Sát thương của bạn: '+(mine?.damage||0)+' · Vàng nhận được: '+(mine?.gold||0)+(battle.enemies.every(e=>!e.alive)?' · Thưởng hạ Boss: 3 trang bị đỏ':''):battle.enemies.every(e=>!e.alive)?'Phần thưởng tầng '+battle.floor+': '+battle.reward?.gold+' vàng'+(battle.reward?.lootTier?' và 1 trang bị ngẫu nhiên':''):'Đội đã bị hạ gục. Không nhận thưởng tầng này.';$('pveClaimBtn').classList.toggle('hidden',(kind==='dungeon'&&!battle.enemies.every(e=>!e.alive))||claimed);$('pveNextFloorBtn').classList.toggle('hidden',kind!=='dungeon'||battle.floor>=5||!battle.enemies.every(e=>!e.alive)||!claimed||hostSocketId!==socket.id||(battle.reward?.claimed?.length||0)<players.length);$('pveExitBtn').classList.remove('hidden');}else renderActions();
 $('pveLog').innerHTML=(battle.log||[]).slice(-12).reverse().map(e=>'<div class="event">'+safe(e.message||e.type+' · '+(e.damage??e.amount??''))+'</div>').join('');
 
}
function syncCommandMenu(){
 const active=!!battle&&battle.status==='active',canAct=active&&!submitted&&!actionPending&&!visualBusy;
 $('pvePlanPanel').classList.toggle('hidden',!canAct);$('pveCardDock').classList.toggle('hidden',!canAct);
 const waiting=active&&!canAct;$('pveWaitingPanel').classList.toggle('hidden',!waiting);
 if(waiting)$('pveWaitingText').textContent=visualBusy?'Đang thi triển animation chiến đấu...':actionPending?'Đang gửi lệnh chiến đấu...':'Đã úp bài. Đang chờ đồng đội hoặc lượt tiếp theo.';
}
function renderActions(){
 const living=battle.enemies.filter(e=>e.alive);
 $('pveActionCards').innerHTML=cards.map(([type,label,art])=>'<button type="button" class="action-card '+type+' '+(selected.includes(type)?'selected':'')+'" data-pve-card="'+type+'" '+(submitted||actionPending||visualBusy?'disabled':'')+'><span class="card-no">'+(cards.findIndex(c=>c[0]===type)+1)+'</span><div class="card-titlebar"><span class="card-type">'+type+'</span><span class="card-name">'+label+'</span></div><div class="action-art-frame"><svg class="action-art" viewBox="0 0 128 128" aria-hidden="true"><use href="/assets/pixel-art.svg#'+art+'"></use></svg></div><span class="card-series">AETHERBOUND · PVE</span></button>').join('');
 document.querySelectorAll('[data-pve-card]').forEach(btn=>btn.onclick=()=>{const t=btn.dataset.pveCard;if(selected.includes(t)){selected=selected.filter(x=>x!==t);delete targets[t];}else if(selected.length<3){selected.push(t);if(t==='ATK'&&living[0])targets[t]=living[0].id;}renderActions();});
 $('pveTargetControls').innerHTML=selected.filter(t=>t==='ATK').map((t,i)=>'<label class="target-row">ATK '+(i+1)+'<select data-pve-target="'+t+'">'+living.map(e=>'<option value="'+safe(e.id)+'" '+((targets[t]||living[0]?.id)===e.id?'selected':'')+'>'+safe(e.name)+' · HP '+e.hp+'/'+e.maxHp+'</option>').join('')+'</select></label>').join('');
 document.querySelectorAll('[data-pve-target]').forEach(select=>select.onchange=()=>{targets[select.dataset.pveTarget]=select.value;});
 $('pvePlanSlots').innerHTML=[0,1,2].map(i=>{const t=selected[i],info=cards.find(c=>c[0]===t);return '<div class="plan-slot '+(t?'filled':'')+'"><span>'+(i+1)+'</span>'+(info?'<b>'+t+'</b><span>'+info[1]+'</span>':'Chọn lá thứ '+(i+1))+'</div>';}).join('');
 $('pveSelectedCount').textContent=selected.length;
 $('pvePlanStatus').textContent=submitted?'Đã úp bài. Đang chờ đồng đội...':actionPending?'Đang gửi lệnh chiến đấu...':visualBusy?'Đang thi triển animation chiến đấu...':'Đã chọn '+selected.length+'/3 lá · Thứ tự: '+selected.join(' → ');
 $('pveSubmitBtn').disabled=submitted||actionPending||visualBusy||selected.length!==3;syncCommandMenu();
}
$('pveSubmitBtn').onclick=async()=>{if(submitted||actionPending||visualBusy||selected.length!==3)return;const target=battle.enemies.find(e=>e.alive)?.id;actionPending=true;syncCommandMenu();renderActions();try{await rpc('pve:act',{actions:selected.map(type=>({type,targetId:targets[type]||target}))});selected=[];targets={};actionPending=false;render();}catch(e){actionPending=false;syncCommandMenu();renderActions();toast(e.message)}};
$('pveClaimBtn').onclick=async()=>{try{if((kind==='dungeon'&&battle.floor>=4&&!window.FTCB_PVE_INVENTORY_HAS_SPACE?.())||(kind==='boss'&&battle.enemies.every(e=>!e.alive)&&!window.FTCB_PVE_INVENTORY_HAS_SPACE?.(3)))throw new Error(kind==='boss'?'Cần ít nhất 3 ô trống trong kho để nhận thưởng boss.':'Kho đồ đã đầy 10/10. Hãy dọn chỗ trước khi nhận trang bị.');const r=await rpc('pve:claim',{}),reward=r.reward||{};if(kind==='dungeon'&&(!Number.isFinite(Number(reward.gold))||Number(reward.gold)<=0))throw new Error('Dữ liệu vàng của phần thưởng không hợp lệ. Chưa ghi nhận nhận thưởng; hãy thử lại sau khi tải lại game.');const rewardId='PVE-'+battle.id+'-'+playerId;const granted=await window.FTCB_GRANT_PVE_REWARD?.(rewardId,reward.gold||0,reward.loot||null);if(!granted)throw new Error('Không thể cập nhật tài khoản.');claimed=true;claimedReward=reward;const lootCount=Array.isArray(reward.loot)?reward.loot.length:reward.loot?1:0;toast(granted.alreadyGranted?'Phần thưởng đã được cộng vào tài khoản trước đó.':'Đã nhận '+(reward.gold||0)+' vàng'+(lootCount?' và '+lootCount+' trang bị'+(kind==='boss'?' đỏ':''):''));render();}catch(e){toast(e.message)}};
$('pveNextFloorBtn').onclick=async()=>{try{claimed=false;selected=[];await rpc('pve:next-floor',{});render();}catch(e){toast(e.message)}};
$('pveExitBtn').onclick=()=>{window.GameAudio?.setBattleMode(false);socket.disconnect();battle=null;clearEntrance();$('pveScreen').classList.add('hidden');$('combatScreen').classList.remove('hidden');};
function toast(message){const el=$('toast');if(el){el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600);}else alert(message);}
})();