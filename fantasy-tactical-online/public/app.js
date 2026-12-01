const socket = io();
const $ = id => document.getElementById(id);
const RACE = {human:['Nhân tộc','♙','Ý chí sinh tồn','HP hiện tại ≤ 50% HP tối đa: hồi 1 HP.'],elf:['Tinh linh','🏹','Linh tiễn','Đòn ATK tiếp theo trong vòng bỏ qua DEF.'],dwarf:['Người lùn','🛡','Thạch phản','Sau khi kích hoạt, lần đầu nhận sát thương ATK trong vòng phản 1 sát thương.'],orc:['Orc','⚔','Cuồng nộ','Đòn ATK tiếp theo trong vòng +1 sát thương.'],demon:['Ma tộc','☠','Ma ấn','Chọn một đối thủ: mọi ATK của mục tiêu trong vòng -1 sát thương, tối thiểu 0.'],dragon:['Long tộc','🐉','Long uy','Chọn một đối thủ: SPD của mục tiêu giảm 1 trong vòng hiện tại.']};
const CARD = {HEAL:['HEAL','Bình hồi máu','heal','Hồi 2 HP cho bản thân.'],ATK:['ATK','Tấn công','atk','Gây sát thương theo chỉ số ATK.'],DEF:['DEF','Phòng thủ','def','Giảm 50% sát thương ATK ở đúng vị trí này, làm tròn xuống.'],SKILL:['SKILL','Kỹ năng','skill','Kích hoạt kỹ năng chủng tộc; tối đa một lần mỗi vòng.'],LOCK:['LOCK','Khóa kỹ năng','lock','Khóa kỹ năng của một đối thủ trong vòng; mỗi người chỉ được khóa một mục tiêu mỗi vòng.']};
let currentMode='1v1', roomCode=null, playerId=null, state=null, privateData=null, selected=[], selectedHeals=[], targets={}, fallbacks={}, supportDraft=null, toastTimer, localPlanSubmitted=false;
let equipmentDraftSelection=[],equipmentDiscardSelection=[],gearArrangement={},selectedEquipCard=null,equipmentPreviewCardId=null,previewLoadoutSlot=null,lastConfirmedEquipmentId=null,lastEquipmentPhase=null,selectedDisarmSlot=null;
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function ensureSocketConnected(timeout=12000){if(socket.connected)return Promise.resolve();return new Promise((resolve,reject)=>{let timer;const done=()=>{clearTimeout(timer);socket.off('connect',connected);};const connected=()=>{done();resolve();};socket.once('connect',connected);timer=setTimeout(()=>{done();reject(new Error('Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.'));},timeout);socket.connect();});}
function rpc(event,payload={}){return new Promise((resolve,reject)=>{let settled=false;const finish=(fn,value)=>{if(settled)return;settled=true;clearTimeout(timer);fn(value);};const timer=setTimeout(()=>finish(reject,new Error('Máy chủ phản hồi quá chậm. Hãy thử lại.')),15000);ensureSocketConnected().then(()=>{if(settled)return;socket.emit(event,payload,result=>result?.ok?finish(resolve,result):finish(reject,new Error(result?.error||'Có lỗi xảy ra.')));}).catch(e=>finish(reject,e));});}
socket.on('connect',()=>{$('connectionDot').classList.add('online');$('connectionText').textContent='Đã kết nối'});
socket.on('disconnect',()=>{$('connectionDot').classList.remove('online');$('connectionText').textContent='Mất kết nối'});
let visualBatch=0,visualEpoch=0,visualRound=0,visualIndex=0,visualQueue=Promise.resolve(),roundEndAnimationCompleteRound=null;
const lockedVisualPlayers=new Set();
let lastSeenRound=null;
socket.on('state',data=>{
 const incoming=data.public;
 if(incoming?.code!==state?.code || incoming?.round!==state?.round || incoming?.status==='lobby'){
  visualEpoch++;visualQueue=Promise.resolve();visualBatch=0;visualIndex=0;lockedVisualPlayers.clear();
 }
 if(incoming&&lastSeenRound!==null&&incoming.round!==lastSeenRound){selected=[];selectedHeals=[];targets={};fallbacks={};supportDraft=null;roundEndAnimationCompleteRound=null;lockedVisualPlayers.clear();localPlanSubmitted=false;}
 if(incoming&&incoming.phase!==lastEquipmentPhase){equipmentDraftSelection=[];equipmentDiscardSelection=[];gearArrangement={};selectedEquipCard=null;equipmentPreviewCardId=null;previewLoadoutSlot=null;lastConfirmedEquipmentId=null;selectedDisarmSlot=null;lastEquipmentPhase=incoming.phase;}
 if(incoming&&incoming.phase!=='planning')localPlanSubmitted=false;
 if(incoming)lastSeenRound=incoming.round;
 state=incoming;privateData=data.private;window.GameAudio?.setBattleMode(!!incoming&&incoming.status!=='lobby'&&incoming.phase!=='finished');render();queueBattleVisuals(state);
});
function showView(id){['accountScreen','rouletteScreen','raceScreen','goldGuideScreen','shopScreen','characterScreen','combatScreen','pveScreen','aiScreen','tutorialResultScreen','homeView','lobbyView','gameView'].forEach(x=>$(x)?.classList.toggle('hidden',x!==id));document.body.classList.remove('menu-open');document.body.classList.toggle('battle-view-active',id==='gameView');if(id!=='gameView'){closeBattleTools();$('battleToolsMenu')?.classList.add('hidden');$('battleToolsToggleBtn')?.setAttribute('aria-expanded','false');}$('mainMenuPanel')?.classList.add('hidden');$('mainMenuBackdrop')?.classList.add('hidden');}
function modeMax(mode){return Number(mode[0])*2}
function currentCharacterLoadout(){return window.FTCB_GET_BATTLE_LOADOUT?.()||null}
document.querySelectorAll('.mode').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));btn.classList.add('active');currentMode=btn.dataset.mode}));
$('createBtn').onclick=async()=>{try{const r=await rpc('room:create',{name:$('createName').value,warriorName:window.FTCB_WARRIOR_NAME||'Chiến binh',mode:currentMode,loadout:currentCharacterLoadout()});roomCode=r.code;playerId=r.playerId;showView('lobbyView');if(state)render()}catch(e){toast(e.message)}};
window.FTCB_START_PRACTICE=async()=>{const button=$('practiceBtn'),original=button?.textContent;if(button?.dataset.busy==='1')return false;if(button){button.dataset.busy='1';button.disabled=true;button.textContent='Đang kết nối chiến trường...';}try{const loadout=currentCharacterLoadout()||{name:window.FTCB_WARRIOR_NAME||'Chiến binh',race:'human',equipped:{}};if($('createName'))$('createName').value=window.FTCB_ACCOUNT_USERNAME||$('createName').value||'Người chơi';await ensureSocketConnected();if(button)button.textContent='Đang tạo trận đấu...';const result=await rpc('practice:start',{name:$('createName')?.value||'Người chơi',warriorName:window.FTCB_WARRIOR_NAME||loadout.name||'Chiến binh',loadout});roomCode=result.code;playerId=result.playerId;if(result.public){state=result.public;privateData=result.private||null;}showView('gameView');if(state)render();else throw new Error('Máy chủ đã tạo trận nhưng chưa gửi trạng thái. Hãy thử lại.');toast('Đã vào đấu tập với bù nhìn.');return true;}catch(e){toast(e.message||'Không thể vào trận đấu.');return false;}finally{if(button){button.dataset.busy='';button.disabled=false;button.textContent=original||'⚔ Đấu tập với bù nhìn';}}};
$('practiceBtn').onclick=()=>window.FTCB_START_PRACTICE();
$('joinBtn').onclick=async()=>{try{const r=await rpc('room:join',{name:$('joinName').value,warriorName:window.FTCB_WARRIOR_NAME||'Chiến binh',code:$('roomCode').value,loadout:currentCharacterLoadout()});roomCode=r.code;playerId=r.playerId;showView('lobbyView');if(state)render()}catch(e){toast(e.message)}};
$('roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,6));
$('copyCodeBtn').onclick=()=>{navigator.clipboard?.writeText(roomCode||'').then(()=>toast('Đã sao chép mã phòng.')).catch(()=>toast('Mã phòng: '+roomCode))};
$('readyBtn').onclick=async()=>{try{const me=state?.players.find(p=>p.id===playerId);await rpc('room:ready',{ready:!me?.ready})}catch(e){toast(e.message)}};
$('startBtn').onclick=async()=>{try{await rpc('game:start')}catch(e){toast(e.message)}};
$('leaveLobbyBtn').onclick=()=>{location.reload()};$('leaveGameBtn').onclick=()=>{location.reload()};
$('backHomeBtn').onclick=()=>location.reload();
$('replayBtn').onclick=async()=>{if(state?.hostSocketId!==socket.id)return toast('Chỉ chủ phòng có thể khởi tạo chơi lại.');if(!confirm('Chơi lại với đúng những người đang ở trong phòng này? Mọi người sẽ trở về phòng chờ và cần sẵn sàng lại.'))return;try{await rpc('game:replay');toast('Đã mở lại phòng. Hãy sẵn sàng để bắt đầu trận mới.')}catch(e){toast(e.message)}};
$('surrenderBtn').onclick=async()=>{const me=state?.players.find(p=>p.id===playerId);if(me?.surrendered)return toast('Bạn đã bỏ phiếu đầu hàng.');if(!confirm('Xác nhận bỏ phiếu đầu hàng? Tất cả đồng đội còn sống phải cùng đầu hàng để kết thúc trận.'))return;try{await rpc('game:surrender');toast('Đã ghi nhận phiếu đầu hàng.')}catch(e){toast(e.message)}};
$('nextRoundBtn').onclick=async()=>{try{selected=[];selectedHeals=[];targets={};fallbacks={};supportDraft=null;await rpc('game:next')}catch(e){toast(e.message)}};
function closeBattleTools(){
 const sidebar=$('battleSidebar');if(sidebar)sidebar.classList.remove('mobile-tool-open');
 $('battleToolsCloseBtn')?.blur();
}
$('battleToolsToggleBtn')?.addEventListener('click',()=>{
 const menu=$('battleToolsMenu'),button=$('battleToolsToggleBtn');if(!menu||!button)return;
 const opening=menu.classList.contains('hidden');menu.classList.toggle('hidden',!opening);button.setAttribute('aria-expanded',String(opening));button.innerHTML=opening?'⌃ <span>Tuỳ chọn</span>':'⌄ <span>Tuỳ chọn</span>';
});
document.querySelectorAll('[data-battle-tool]').forEach(button=>button.addEventListener('click',()=>{
 const sidebar=$('battleSidebar');if(!sidebar)return;
 sidebar.dataset.activeTool=button.dataset.battleTool;sidebar.classList.add('mobile-tool-open');
 $('battleToolsMenu')?.classList.add('hidden');$('battleToolsToggleBtn')?.setAttribute('aria-expanded','false');$('battleToolsToggleBtn').innerHTML='⌄ <span>Tuỳ chọn</span>';
}));
$('battleToolsCloseBtn')?.addEventListener('click',closeBattleTools);

function queueBattleVisuals(nextState){
 if(!nextState||!Array.isArray(nextState.visuals))return;
 if(visualRound!==nextState.round){visualRound=nextState.round;visualIndex=0;}
 const pending=nextState.visuals.slice(visualIndex);visualIndex=nextState.visuals.length;
 // Keep the last server-calculated HP hidden until each queued hit reaches its target.
 if(!pending.length){if(nextState.phase==='round-end'&&!visualBatch&&roundEndAnimationCompleteRound!==nextState.round){roundEndAnimationCompleteRound=nextState.round;render();}return;}
 const epoch=visualEpoch;
 const staged=new Set();
 for(const action of pending){
  const id=action.type==='HEAL'?action.playerId:action.targetId;
  if(!id||staged.has(id)||!Number.isFinite(action.hpBefore))continue;
  staged.add(id);
  setFighterHp(pvpFighter(id),action.hpBefore);
 }
 visualBatch++;
 $('finishedPanel').classList.add('hidden');
 const groups=[];
 for(const action of pending){
  const last=groups.at(-1);
  if(last && last[0].position===action.position && last[0].order===action.order)last.push(action);
  else groups.push([action]);
 }
 for(const group of groups){
  visualQueue=visualQueue.then(async()=>{
   if(epoch!==visualEpoch)return;
   // Independent fighters act together. Preserve server HP order for a shared recipient.
   const recipients=new Map();
   for(const action of group){
    const id=action.targetId||action.playerId;
    const previous=recipients.get(id)||Promise.resolve();
    recipients.set(id,previous.then(()=>epoch===visualEpoch&&playBattleVisual(action)));
   }
   await Promise.all(recipients.values());
  }).catch(error=>console.error('Battle animation',error));
 }
 visualQueue.then(()=>{
  if(epoch!==visualEpoch)return;
  visualBatch--;
  if(visualBatch)return;
  if(state.phase==='round-end')roundEndAnimationCompleteRound=state.round;
  render();
 });
}
const BATTLE_ANIMATION_MS=1300;
function wait(ms){return new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms))}
function pvpFighter(id){return $('gameView').querySelector('[data-player-id="'+CSS.escape(String(id))+'"]')}
function setFighterHp(el,hp){if(!el||!Number.isFinite(hp))return;const p=state?.players.find(x=>x.id===el.dataset.playerId);if(!p?.character)return;const c=p.character;const value=Math.max(0,Math.min(c.maxHp,hp));const percent=(value/c.maxHp*100)+'%';const stat=el.querySelector('.stats span:first-child b');const label=el.querySelector('.fighter-hp-label b');const fill=el.querySelector('.hp-fill');const panelFill=el.querySelector('.fighter-hp-track span');if(stat)stat.textContent=value+'/'+c.maxHp;if(label)label.textContent=value+'/'+c.maxHp;if(fill)fill.style.width=percent;if(panelFill)panelFill.style.width=percent;el.classList.toggle('dead',value===0);if(p.id===playerId){$('ownHudHp').textContent=value+'/'+c.maxHp;$('ownHudHpFill').style.width=percent;}}
function showDamageNumber(el,damage){if(!el||!Number.isFinite(damage)||damage<=0)return;const art=el.querySelector('.character-art')||el;const targetPlayer=state?.players.find(p=>p.id===el.dataset.playerId);const myPlayer=state?.players.find(p=>p.id===playerId);const side=targetPlayer&&myPlayer&&targetPlayer.team===myPlayer.team?'own':'enemy';const number=document.createElement('span');number.className='damage-number damage-number-'+side;number.textContent='-'+damage;number.setAttribute('aria-hidden','true');art.appendChild(number);setTimeout(()=>number.remove(),1050);number.addEventListener('animationend',()=>number.remove(),{once:true});}
async function playBattleVisual(action){
 const source=pvpFighter(action.playerId);
 const target=action.targetId?pvpFighter(action.targetId):null;
 if(!source)return;
 const pulse=async(el,cls)=>{if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);await wait(BATTLE_ANIMATION_MS);el.classList.remove(cls)};
 if(action.type==='ATK'&&target){
  setFighterHp(target,action.hpBefore);
  const art=target.querySelector('.character-art');
  const slash=action.blockedByDef?'fx-blocked-slash':'fx-normal-slash';
  art?.classList.toggle('guard-active',!!action.blockedByDef);
  art?.classList.add(slash);
  const impactMs=BATTLE_ANIMATION_MS*(action.blockedByDef?0.25:0.5);
  await wait(impactMs);
  if(!target.isConnected)return;
  window.GameAudio?.play(action.blockedByDef?'clang':'atk');
  if(action.damage>0)target.classList.add('fx-hit');
  setFighterHp(target,action.hpAfter);
  showDamageNumber(target,action.damage);
  await wait(Math.max(0,BATTLE_ANIMATION_MS-impactMs));
  if(art)art.classList.remove('fx-blocked-slash','fx-normal-slash','guard-active');
  target.classList.remove('fx-hit');
  return;
 }
 if(['REFLECT','RECOIL'].includes(action.type)&&target){
  setFighterHp(target,action.hpBefore);
  target.classList.remove('fx-hit');void target.offsetWidth;target.classList.add('fx-hit');
  const impactMs=100;
  await wait(impactMs);
  setFighterHp(target,action.hpAfter);
  showDamageNumber(target,action.damage);
  await wait(Math.max(0,BATTLE_ANIMATION_MS-impactMs));
  target.classList.remove('fx-hit');
  return;
 }
 if(action.type==='HEAL'){setFighterHp(source,action.hpBefore);window.GameAudio?.play('skill');await pulse(source,'fx-skill');setFighterHp(source,action.hpAfter);return}
 if(action.type==='DEF'){window.GameAudio?.play('def');const art=source.querySelector('.character-art');if(art){art.classList.remove('guard-active');void art.offsetWidth;art.classList.add('guard-active');}await wait(BATTLE_ANIMATION_MS);art?.classList.remove('guard-active');return}
 if(action.type==='SKILL'){window.GameAudio?.play(action.blocked?'blocked':'skill');const cls=action.blocked?'fx-skill-blocked':'fx-skill';source.classList.remove('fx-skill','fx-skill-blocked');void source.offsetWidth;await pulse(source,cls);return}
 if(action.type==='LOCK'){
  window.GameAudio?.play('lock');
  const interceptsSkill=!!target&&Array.isArray(state?.visuals)&&state.visuals.some(v=>v.type==='SKILL'&&v.playerId===action.targetId&&(v.position>action.position||(v.position===action.position&&v.order>action.order))&&v.blocked);
  const cast=pulse(source,'fx-lock-cast');
  if(interceptsSkill){
   lockedVisualPlayers.add(action.targetId);
   target.classList.add('chains-active');
   target.classList.remove('lock-captured');void target.offsetWidth;target.classList.add('lock-captured');
   const area=target.querySelector('[data-skill-area]');if(area)area.classList.add('locked-skill');
  }
  await cast;
 }
}
function render(){if(!state)return;roomCode=state.code;$('lobbyCode').textContent=state.code;$('lobbyMode').textContent=state.mode;$('lobbyCount').textContent=`${state.players.length} / ${modeMax(state.mode)}`;
 const lobby=state.status==='lobby';if(lobby)showView('lobbyView');else showView('gameView');
 if(lobby){$('playerList').innerHTML=state.players.map((p,i)=>`<div class="player-row"><div class="player-avatar">${i+1}</div><div class="player-name">${esc(p.name||'Người chơi')} ${p.id===playerId?'<small>(bạn)</small>':''}</div><span class="team-tag ${p.team===0?'a':'b'}">ĐỘI ${p.team===0?'A':'B'}</span><span class="ready-tag ${p.ready?'yes':''}">${p.ready?'SẴN SÀNG':'CHƯA SẴN SÀNG'}</span></div>`).join('');const me=state.players.find(p=>p.id===playerId);$('readyBtn').textContent=me?.ready?'Hủy sẵn sàng':'Sẵn sàng';$('startBtn').classList.toggle('hidden',state.hostSocketId!==socket.id);$('lobbyHint').textContent=state.players.length<modeMax(state.mode)?`Đang chờ ${modeMax(state.mode)-state.players.length} người chơi nữa.`:'Đã đủ người. Tất cả cần sẵn sàng trước khi bắt đầu.';return;}
 renderGame();}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderGame(){
 const me=state.players.find(p=>p.id===playerId);
 if(state.phase==='finished'&&me?.taxDue&&window.FTCB_APPLY_BATTLE_TAX){const paid=window.FTCB_APPLY_BATTLE_TAX(state.code);if(paid>0)toast('Hiệu ứng trang bị: đã trừ '+paid+' vàng sau trận đấu.');}
 $('gameRoomCode').textContent=state.practice?'ĐẤU TẬP':state.code;
 $('roundTitle').textContent=state.practice?(state.phase==='finished'?'Đấu tập hoàn tất':state.phase==='disarm-choice'?'Đấu tập · Chọn vũ khí để bỏ':state.phase.startsWith('equipment-')?'Đấu tập · Chuẩn bị trang bị':`Đấu tập · Vòng ${state.round}`):state.phase==='finished'?'Trận đấu kết thúc':state.phase==='disarm-choice'?'Chọn vũ khí để bỏ':state.phase.startsWith('equipment-')?'Chuẩn bị trang bị':`Vòng ${state.round}`;
 $('phasePill').textContent=({ 'equipment-exchange':'ĐỔI VŨ KHÍ','equipment-choose':'CHỌN TRANG BỊ','equipment-pick':'ĐỐI THỦ CHỌN','equipment-arrange':'SẮP XẾP TRANG BỊ','disarm-choice':'BUỘC BỎ VŨ KHÍ',planning:'CHỌN BÀI',resolving:'ĐANG GIẢI QUYẾT','round-end':'KẾT THÚC VÒNG',finished:'KẾT THÚC TRẬN'})[state.phase]||'TRẬN ĐẤU';
 $('surrenderBtn').classList.toggle('hidden',state.phase.startsWith('equipment-')||state.phase==='disarm-choice'||state.phase==='finished'||!me?.alive);
 $('surrenderBtn').disabled=!!me?.surrendered;$('surrenderBtn').textContent=me?.surrendered?'Đã bỏ phiếu':'Đầu hàng';
 const myTeam=me?.team??0,enemyTeam=1-myTeam,topPlayers=state.players.filter(p=>p.team===enemyTeam),bottomPlayers=state.players.filter(p=>p.team===myTeam);
 $('teamTopLabel').textContent=topPlayers.some(p=>p.isDummy)?'BÙ NHÌN · ĐỐI THỦ':'ĐỘI '+(enemyTeam===0?'A':'B')+' · ĐỐI THỦ';$('teamBottomLabel').textContent='ĐỘI '+(myTeam===0?'A':'B')+' · ĐỘI CỦA BẠN';
 $('teamTopLabel').className='team-label '+(enemyTeam===0?'team-a-label':'team-b-label');$('teamBottomLabel').className='team-label '+(myTeam===0?'team-a-label':'team-b-label')+' team-own-label';
 const formationClass='fighters-'+(state.mode?.[0]||1);
 $('teamTop').className='fighter-grid '+formationClass;
 $('teamBottom').className='fighter-grid '+formationClass;
 if(!visualBatch && !(state.visuals?.length>visualIndex && $('teamTop').childElementCount)){$('teamTop').innerHTML=topPlayers.map(p=>fighter(p)).join('');$('teamBottom').innerHTML=bottomPlayers.map(p=>fighter(p)).join('');}
 window.FTCB_SYNC_BATTLE_ENTRY?.($('teamTop'),$('teamBottom'),state.status==='playing'&&state.phase!=='finished'?state.code+':'+state.players.map(p=>p.id).join(','):null);
 renderBattleSidebar(me);renderEquipmentSidebar(me);renderHealItems(me);if(!visualBatch)renderOwnBattleHud(me);$('battleCardDock').classList.toggle('hidden',state.phase!=='planning');
 const equipmentPhase=state.phase.startsWith('equipment-')||state.phase==='disarm-choice',planning=state.phase==='planning',waitingForSubmit=planning&&(!!me?.submitted||localPlanSubmitted);
 $('equipmentPanel').classList.toggle('hidden',!equipmentPhase);$('planningPanel').classList.toggle('hidden',!planning||waitingForSubmit);$('pvpWaitingPanel').classList.toggle('hidden',!waitingForSubmit);
 if(waitingForSubmit)$('pvpWaitingText').textContent=me?.surrendered?'Đã bỏ phiếu đầu hàng. Đang chờ những người chơi còn lại.':'Đã úp bài. Đang chờ đồng đội và đối thủ xác nhận.';
 $('roundEndPanel').classList.toggle('hidden',state.phase!=='round-end'||roundEndAnimationCompleteRound!==state.round);$('finishedPanel').classList.toggle('hidden',state.phase!=='finished'||visualBatch>0);
 if(equipmentPhase)renderEquipmentPanel(me);
 if(planning){if(waitingForSubmit){$('submitPlanBtn').disabled=true;if(me?.submitted){$('handCards').innerHTML='<div class="muted">Bài đã được úp. Chờ các người chơi khác xác nhận.</div>';$('planSlots').innerHTML='';$('targetControls').innerHTML='';$('supportControls').innerHTML='';}}else renderHand();}
 if(state.phase==='round-end'){$('roundEndTitle').textContent=`Vòng ${state.round} hoàn tất`;$('roundEndText').textContent='Các hành động đã được xử lý. Chủ phòng có thể bắt đầu vòng tiếp theo.';$('nextRoundBtn').classList.toggle('hidden',state.hostSocketId!==socket.id);}
 if(state.phase==='finished'){const winner=state.winner;$('winnerTitle').textContent=winner===null?'Kết quả chưa phân định':`ĐỘI ${winner===0?'A':'B'} CHIẾN THẮNG`;$('winnerText').textContent=winner===null?'Hai đội bị loại đồng thời. Kết quả trận này là hòa.':'Trận đấu đã kết thúc.';$('replayBtn').classList.toggle('hidden',state.hostSocketId!==socket.id||!!state.practice);$('replayWaitText').classList.toggle('hidden',state.hostSocketId===socket.id||!!state.practice);}
 if(privateData?.peek){const msg=`Long nhãn: đối thủ ${state.players.find(p=>p.id===privateData.peek.target)?.name||''} có lá chưa lật là ${privateData.peek.card}.`;if(!$('eventLog').innerText.includes(msg))$('eventLog').insertAdjacentHTML('afterbegin',`<div class="event latest">${esc(msg)}</div>`);}
}
function renderHealItems(me){
 const root=$('healItems');if(!root)return;
 const remaining=privateData?.healsRemaining??me?.healsRemaining??2;
 const canUse=state.phase==='planning'&&!me?.submitted&&!localPlanSubmitted&&me?.alive&&remaining>0&&(me.character?.hp||0)<(me.character?.maxHp||0);
 root.innerHTML='<div class="heal-rail-title">VẬT PHẨM</div>'+[0,1].map(i=>{
  const id='HEAL-'+(i+1),available=i<remaining,picked=selectedHeals.find(x=>x.id===id);
  const position=picked?'<select data-heal-position="'+id+'" aria-label="Vị trí dùng bình hồi máu"><option value="0" '+(picked.position===0?'selected':'')+'>Vị trí 1</option><option value="1" '+(picked.position===1?'selected':'')+'>Vị trí 2</option><option value="2" '+(picked.position===2?'selected':'')+'>Vị trí 3</option></select>':'';
  return '<div class="heal-item-wrap"><button type="button" class="heal-item '+(available?'':'used')+' '+(picked?'selected':'')+'" data-heal="'+(i+1)+'" '+(canUse&&available?'':'disabled')+'><span class="heal-bottle">⚗</span><b>BÌNH HỒI</b><small>+2 HP</small><em>'+(available?'CÒN DÙNG':'ĐÃ DÙNG')+'</em></button>'+position+'</div>';
 }).join('')+'<p class="heal-rail-note">Bình hồi máu là vật phẩm riêng, không chiếm 1 trong 4 lá bài. Tối đa 2 bình/trận.</p>';
 root.querySelectorAll('[data-heal]').forEach(btn=>btn.onclick=()=>{
  const id='HEAL-'+btn.dataset.heal,index=selectedHeals.findIndex(x=>x.id===id);
  if(index>=0)selectedHeals.splice(index,1);
  else if(selectedHeals.length<remaining&&canUse)selectedHeals.push({id,position:0});
  renderHand();
 });
 root.querySelectorAll('[data-heal-position]').forEach(el=>el.onchange=()=>{
  const item=selectedHeals.find(x=>x.id===el.dataset.healPosition);if(item)item.position=Number(el.value);
 });
}
function equipmentLabel(item){const names={helmet:'Mũ',armor:'Giáp',boots:'Giày',weapon:'Vũ khí'};return {name:names[item.type]||item.type,icon:pixelArt(item.type,'equipment-illustration'),stat:item.type==='weapon'?'+ATK':item.type==='boots'?'+SPD':'+HP'};}
function equipmentCard(item,selected=false,draggable=false){const meta=equipmentLabel(item),race=RACE[item.race]?.[0]||item.race;return `<button type="button" class="equipment-card ${selected?'selected':''}" data-equip-card="${item.id}" ${draggable?'draggable="true"':''}><span class="equipment-icon">${meta.icon}</span><b>${meta.name}</b><span>${race}</span><small>${meta.stat} ${item.tier}</small></button>`;}
function equipmentPreviewMarkup(item){
 if(!item)return '';
 const meta=equipmentLabel(item),race=RACE[item.race]?.[0]||item.race;
 const lines=Array.isArray(item.lines)?item.lines:[];
 return '<div class="equipment-preview-detail"><b>'+esc(item.name||meta.name)+' · '+esc(race||'Trang bị')+'</b><span>'+esc(meta.stat)+' '+esc(item.tier||'')+(item.disabled?' · VÔ HIỆU HÓA':'')+'</span>'+(item.description||item.desc?'<p>'+esc(item.description||item.desc)+'</p>':'')+(lines.length?'<div>'+lines.map(line=>'<p><strong>'+esc(line.name||'Thuộc tính')+'</strong> · '+esc(line.desc||'')+'</p>').join('')+'</div>':'')+'<small>Đang xem mô tả · Nhấn lần nữa vào món này để xác nhận chọn.</small></div>';
}

document.addEventListener('click',event=>{
 if(!state||!String(state.phase||'').startsWith('equipment-'))return;
 const target=event.target;
 if(target.closest('[data-equip-card],[data-loadout-slot],#equipmentActionBtn,#saveEquipmentBtn'))return;
 let changed=false;
 if(equipmentPreviewCardId!==null){equipmentPreviewCardId=null;changed=true;}
 if(previewLoadoutSlot!==null){previewLoadoutSlot=null;changed=true;}
 if(selectedEquipCard!==null){selectedEquipCard=null;changed=true;}
 if(lastConfirmedEquipmentId!==null){
  equipmentDraftSelection=equipmentDraftSelection.filter(id=>id!==lastConfirmedEquipmentId);
  equipmentDiscardSelection=equipmentDiscardSelection.filter(id=>id!==lastConfirmedEquipmentId);
  lastConfirmedEquipmentId=null;changed=true;
 }
 if(changed){
  const me=state.players?.find(player=>player.id===playerId);
  if(me){renderEquipmentPanel(me);if(state.phase==='equipment-arrange')renderEquipmentSidebar(me);}
 }
});
function renderEquipmentPanel(me){
 const phase=state.phase,progress=state.equipmentProgress||{},total=progress.total||state.players.length;
 $('equipmentProgress').textContent=`Đổi vũ khí ${progress.exchange||0}/${total} · Chọn 3 lá ${progress.choose||0}/${total} · Chọn lá đối thủ ${progress.pick||0}/${total} · Sắp xếp ${progress.arrange||0}/${total}`;
 const cards=$('equipmentDraftCards'),btn=$('equipmentActionBtn'),status=$('equipmentStatus');
 btn.onclick=null;btn.disabled=true;cards.innerHTML='';
 if(phase==='disarm-choice'){
  $('equipmentTitle').textContent='“vl bạn ơi bỏ kiếm xuống”';
  $('equipmentDescription').textContent='Bạn đang cầm hai vũ khí. Hãy tự chọn một món để bỏ; vũ khí còn lại sẽ tiếp tục có hiệu lực.';
  const choices=privateData?.disarmChoice||[];
  if(!choices.length){status.textContent='Đang chờ đối thủ được chọn tự bỏ một trong hai vũ khí.';btn.textContent='Đang chờ đối thủ';return;}
  cards.innerHTML=choices.map(item=>{const race=RACE[item.race]?.[0]||item.race||'Trang bị';return '<button type="button" class="equipment-card '+(selectedDisarmSlot===item.slot?'selected':'')+'" data-disarm-slot="'+esc(item.slot)+'"><span class="equipment-icon">'+pixelArt('weapon','equipment-illustration')+'</span><b>'+esc(item.name)+'</b><span>'+esc(race)+'</span><small>Vũ khí · '+esc(item.tier)+'</small></button>';}).join('');
  cards.querySelectorAll('[data-disarm-slot]').forEach(el=>el.onclick=()=>{selectedDisarmSlot=el.dataset.disarmSlot;renderEquipmentPanel(me);});
  status.textContent=selectedDisarmSlot?'Đã chọn vũ khí cần bỏ.':'Chọn một trong hai vũ khí của bạn.';
  btn.textContent='Xác nhận bỏ vũ khí';btn.disabled=!selectedDisarmSlot;
  btn.onclick=async()=>{try{await rpc('equipment:disarm',{slot:selectedDisarmSlot});selectedDisarmSlot=null;toast('Đã bỏ vũ khí bạn chọn.')}catch(e){toast(e.message)}};
 }else if(phase==='equipment-exchange'){
  $('equipmentTitle').textContent='Đổi vũ khí bắt buộc';
  $('equipmentDescription').textContent='Nếu 6 lá ban đầu không có vũ khí, hãy bỏ đúng 2 lá để đổi lấy 1 vũ khí ngẫu nhiên. Tay bài sau đổi còn 5 lá.';
  if(!privateData.equipmentExchangeNeeded){status.textContent='Bạn đã có vũ khí hoặc đã đổi xong. Đang chờ những người chơi khác.';btn.textContent='Đã hoàn tất';return;}
  const hand=privateData.equipmentHand||[];
  cards.innerHTML=hand.map(c=>equipmentCard(c,equipmentDiscardSelection.includes(c.id))).join('')+equipmentPreviewMarkup(hand.find(c=>c.id===equipmentPreviewCardId));
  document.querySelectorAll('[data-equip-card]').forEach(el=>el.onclick=()=>{const id=el.dataset.equipCard;if(equipmentPreviewCardId!==id){equipmentPreviewCardId=id;renderEquipmentPanel(me);return;}equipmentPreviewCardId=null;equipmentDiscardSelection=equipmentDiscardSelection.includes(id)?equipmentDiscardSelection.filter(x=>x!==id):equipmentDiscardSelection.length<2?[...equipmentDiscardSelection,id]:equipmentDiscardSelection;lastConfirmedEquipmentId=equipmentDiscardSelection[equipmentDiscardSelection.length-1]||null;renderEquipmentPanel(me);});
  status.textContent=`Chọn 2 lá để bỏ: ${equipmentDiscardSelection.length}/2`;btn.textContent='Đổi lấy 1 vũ khí ngẫu nhiên';btn.disabled=equipmentDiscardSelection.length!==2;
  btn.onclick=async()=>{try{await rpc('equipment:exchange',{discardIds:equipmentDiscardSelection});equipmentDiscardSelection=[];toast('Đã đổi trang bị.')}catch(e){toast(e.message)}};
 }else if(phase==='equipment-choose'){
  $('equipmentTitle').textContent='Chọn 3 trang bị';
  $('equipmentDescription').textContent='Chọn 3 lá trong tay. Các lá còn lại sẽ được đưa cho đối thủ trực tiếp chọn 1 lá.';
  if(privateData.equipmentSelected?.length){status.textContent='Bạn đã chọn xong 3 lá. Đang chờ những người chơi khác.';btn.textContent='Đã xác nhận';return;}
  const hand=privateData.equipmentHand||[];
  cards.innerHTML=hand.map(c=>equipmentCard(c,equipmentDraftSelection.includes(c.id))).join('')+equipmentPreviewMarkup(hand.find(c=>c.id===equipmentPreviewCardId));
  document.querySelectorAll('[data-equip-card]').forEach(el=>el.onclick=()=>{const id=el.dataset.equipCard;if(equipmentPreviewCardId!==id){equipmentPreviewCardId=id;renderEquipmentPanel(me);return;}equipmentPreviewCardId=null;equipmentDraftSelection=equipmentDraftSelection.includes(id)?equipmentDraftSelection.filter(x=>x!==id):equipmentDraftSelection.length<3?[...equipmentDraftSelection,id]:equipmentDraftSelection;lastConfirmedEquipmentId=equipmentDraftSelection[equipmentDraftSelection.length-1]||null;renderEquipmentPanel(me);});
  status.textContent=`Đã chọn ${equipmentDraftSelection.length}/3 lá`;btn.textContent='Xác nhận 3 trang bị';btn.disabled=equipmentDraftSelection.length!==3;
  btn.onclick=async()=>{try{await rpc('equipment:choose',{cardIds:equipmentDraftSelection});equipmentDraftSelection=[];toast('Đã chốt 3 trang bị.')}catch(e){toast(e.message)}};
 }else if(phase==='equipment-pick'){
  $('equipmentTitle').textContent='Chọn trang bị cho đối thủ';
  $('equipmentDescription').textContent='Bạn phải chọn 1 trong các lá còn lại của người chơi đối diện trực tiếp. Lá được chọn là bắt buộc trang bị.';
  if(privateData.equipmentPickDone){status.textContent='Bạn đã chọn trang bị cho đối thủ. Đang chờ những người chơi khác.';btn.textContent='Đã chọn';return;}
  const opts=privateData.equipmentPickOptions||[];
  cards.innerHTML=opts.map(c=>equipmentCard(c,equipmentDraftSelection[0]===c.id)).join('')+equipmentPreviewMarkup(opts.find(c=>c.id===equipmentPreviewCardId));
  document.querySelectorAll('[data-equip-card]').forEach(el=>el.onclick=()=>{const id=el.dataset.equipCard;if(equipmentPreviewCardId!==id){equipmentPreviewCardId=id;renderEquipmentPanel(me);return;}equipmentPreviewCardId=null;equipmentDraftSelection=[id];lastConfirmedEquipmentId=id;renderEquipmentPanel(me);});
  status.textContent=equipmentDraftSelection.length?'Đã chọn 1/1 lá.':'Chọn một lá trong tay đối thủ.';btn.textContent='Chốt lá trang bị';btn.disabled=!equipmentDraftSelection.length;
  btn.onclick=async()=>{try{await rpc('equipment:pick',{cardId:equipmentDraftSelection[0]});equipmentDraftSelection=[];toast('Đã chọn trang bị cho đối thủ.')}catch(e){toast(e.message)}};
 }else{
  $('equipmentTitle').textContent='Sắp xếp trang bị lên nhân vật';
  $('equipmentDescription').textContent='Kéo từng lá vào vị trí trên nhân vật. Có thể đặt mọi loại trang bị ở mọi vị trí; riêng vũ khí bắt buộc ở ô tay.';
  status.textContent=privateData.equipmentArrangeDone?'Bạn đã xác nhận trang bị. Đang chờ những người chơi khác.':'Hoàn tất sắp xếp ở bảng nhân vật bên phải.';
  btn.textContent='Sắp xếp tại bảng bên phải';btn.disabled=true;
 }
}
function renderEquipmentSidebar(me){
 const root=$('loadoutContent');if(!root)return;
 if(!me?.character){root.innerHTML='<p class="muted">Nhân vật sẽ xuất hiện khi trận bắt đầu.</p>';return;}
 const phase=state.phase,arranging=phase==='equipment-arrange'&&!privateData.equipmentArrangeDone;
 const items=privateData?.equipmentToArrange||[];
 const gear=me.character.gear||{};
 const slots=[['head','ĐẦU'],['body','THÂN'],['legs','CHÂN'],['hand','TAY'],...(gear.offhand?[['offhand','TAY PHỤ']]:[])];
 const previewGear=arranging?{head:items.find(x=>gearArrangement.head===x.id),body:items.find(x=>gearArrangement.body===x.id),legs:items.find(x=>gearArrangement.legs===x.id),hand:items.find(x=>gearArrangement.hand===x.id)}:gear;
 const slotContent=slots.map(([key,label])=>{
  const item=arranging?items.find(x=>gearArrangement[key]===x.id):gear[key];
  const meta=item?equipmentLabel(item):null;
  return `<button type="button" class="loadout-slot ${item?'filled':''} ${key==='hand'||key==='offhand'?'hand-slot':''} ${selectedEquipCard?'slot-ready':''}" data-loadout-slot="${key}" title="${item?'Bấm để tháo trang bị và đưa về khay':selectedEquipCard?'Bấm để lắp trang bị đang chọn':'Chọn một lá rồi bấm vào đây'}"><small>${label}</small><b>${item?meta.icon+' '+meta.name:'Bấm để lắp trang bị'}</b>${item?`<span>${item.race?(RACE[item.race]?.[0]||item.race):'Trang bị cá nhân'} · ${meta.stat} ${item.tier}${item.disabled?' · VÔ HIỆU HÓA':''}</span>`:''}${arranging&&item?'<em> Bấm để tháo ↶</em>':''}</button>`;
 }).join('');
 const tray=arranging?items.filter(item=>!Object.values(gearArrangement).includes(item.id)).map(item=>equipmentCard(item,selectedEquipCard===item.id,false)).join(''):'';
 const previewItem=items.find(item=>item.id===equipmentPreviewCardId);
 const allPlaced=items.length>0&&Object.keys(gearArrangement).filter(k=>gearArrangement[k]).length===items.length;
 root.innerHTML=`<div class="loadout-avatar">${characterArt(me.character.race,'loadout-sprite',Math.max(0,me.character.hp/me.character.maxHp*100),previewGear)}<div class="loadout-slots">${slotContent}</div></div>${arranging?`<p class="loadout-hint">${selectedEquipCard?'Đã xác nhận chọn trang bị. Bấm vị trí muốn lắp.':'Nhấn một lá để xem mô tả; nhấn lại đúng lá đó để xác nhận chọn.'}</p><div class="loadout-tray">${tray||'<span class="muted">Không còn trang bị trong khay.</span>'}</div>${equipmentPreviewMarkup(previewItem)}<button id="saveEquipmentBtn" class="primary wide" ${allPlaced?'':'disabled'}>Xác nhận trang bị</button>`:''}${!arranging&&Object.keys(gear).length?'<div class="loadout-stats">HP '+me.character.maxHp+' · SPD '+me.character.spd+' · ATK '+me.character.atk+'</div>':''}${phase==='equipment-arrange'&&privateData.equipmentArrangeDone?'<p class="muted">Đã hoàn tất. Đang chờ những người chơi khác.</p>':''}`;
 if(arranging){
  document.querySelectorAll('[data-equip-card]').forEach(el=>{
   el.onclick=()=>{const id=el.dataset.equipCard;if(equipmentPreviewCardId!==id){equipmentPreviewCardId=id;renderEquipmentSidebar(me);return;}equipmentPreviewCardId=null;selectedEquipCard=selectedEquipCard===id?null:id;lastConfirmedEquipmentId=null;renderEquipmentSidebar(me);};
  });
  document.querySelectorAll('[data-loadout-slot]').forEach(el=>{
   el.onclick=()=>{
    const slot=el.dataset.loadoutSlot,current=gearArrangement[slot];
    if(selectedEquipCard){
     const item=items.find(x=>x.id===selectedEquipCard);if(!item)return;
     if(item.type==='weapon'&&slot!=='hand'){toast('Vũ khí bắt buộc phải ở ô tay.');return;}
     if(item.type!=='weapon'&&slot==='hand'&&items.some(x=>x.type==='weapon')){toast('Ô tay dành riêng cho vũ khí.');return;}
     for(const [other,cid] of Object.entries(gearArrangement))if(cid===item.id)delete gearArrangement[other];
     if(current)delete gearArrangement[slot];
     gearArrangement[slot]=item.id;selectedEquipCard=null;previewLoadoutSlot=null;renderEquipmentSidebar(me);return;
    }
    if(current){
     if(previewLoadoutSlot!==slot){previewLoadoutSlot=slot;equipmentPreviewCardId=current;renderEquipmentSidebar(me);return;}
     delete gearArrangement[slot];selectedEquipCard=null;previewLoadoutSlot=null;equipmentPreviewCardId=null;renderEquipmentSidebar(me);return;
    }
    toast('Hãy xác nhận chọn một lá trang bị trong khay trước.');
   };
  });
  $('saveEquipmentBtn')?.addEventListener('click',async()=>{try{await rpc('equipment:arrange',{arrangement:gearArrangement});toast('Đã xác nhận trang bị.')}catch(e){toast(e.message)}});
 }
}
function renderOwnBattleHud(me){
 const c=me?.character;if(!c)return;
 const hp=Math.max(0,Math.min(c.maxHp,c.hp));
 $('ownHudName').textContent=c.name||me.name||'Chiến binh';
 $('ownHudHp').textContent=hp+'/'+c.maxHp;
 $('ownHudHpFill').style.width=(c.maxHp>0?hp/c.maxHp*100:0)+'%';
 $('ownHudSpd').textContent=c.spd;
}
function renderBattleSidebar(me){
 const own=me?.character, ownInfo=own?(RACE[own.race]||[]):[];
 $('ownSkillPanel').innerHTML=ownInfo.length?'<div class="skill-owner"><span class="skill-race">'+esc(ownInfo[0])+'</span><span class="skill-name">'+esc(ownInfo[2])+'</span></div><p>'+esc(ownInfo[3])+'</p><small>Kỹ năng chủng tộc · Tối đa 1 lần mỗi vòng</small>':'<p class="muted">Kỹ năng sẽ xuất hiện khi nhân vật được chọn.</p>';
 const enemies=state.players.filter(p=>p.team!==me?.team&&p.character);
 const used=(state.visuals||[]).filter(a=>a.type==='SKILL'&&enemies.some(p=>p.id===a.playerId));
 const seen=new Set();
 const skillCards=used.filter(a=>{if(seen.has(a.playerId))return false;seen.add(a.playerId);return true;}).map(a=>{
  const p=enemies.find(x=>x.id===a.playerId), info=RACE[p.character.race]||[];
  return {id:p.id,name:p.name,race:info[0]||p.character.race,skill:info[2]||'Kỹ năng chủng tộc',desc:info[3]||'Chưa có mô tả.'};
 });
 $('enemySkillCards').innerHTML=skillCards.length?skillCards.map((s,i)=>'<button class="enemy-skill-card" data-enemy-skill="'+esc(s.id)+'"><span class="skill-card-tag">ĐỐI THỦ · '+esc(s.race)+'</span><b>'+esc(s.name)+'</b><span>'+esc(s.skill)+'</span><small>Nhấn để xem mô tả ↗</small></button>').join(''):'<div class="muted skill-empty">Đối thủ chưa kích hoạt kỹ năng trong vòng này.</div>';
 document.querySelectorAll('[data-enemy-skill]').forEach(btn=>btn.onclick=()=>{
  const s=skillCards.find(x=>x.id===btn.dataset.enemySkill);if(!s)return;
  $('enemySkillDetail').innerHTML='<div class="detail-heading"><span>'+esc(s.race)+'</span><b>'+esc(s.skill)+'</b></div><p><strong>'+esc(s.name)+'</strong>: '+esc(s.desc)+'</p>';
  document.querySelectorAll('.enemy-skill-card').forEach(x=>x.classList.toggle('active',x===btn));
 });
 if(!skillCards.length)$('enemySkillDetail').innerHTML='<p class="muted">Chọn một thẻ kỹ năng sau khi đối thủ sử dụng.</p>';
 $('eventLog').innerHTML=(state.events||[]).slice().reverse().map((e,i)=>'<div class="event '+(i===0?'latest':'')+'">'+esc(e)+'</div>').join('')||'<div class="muted">Chưa có diễn biến.</div>';
}
function characterArt(id,cls='',hpPct=100,gear={}){const slots=[['head','helmet'],['body','armor'],['legs','boots']];const overlays=slots.map(([key,shape])=>{const item=gear?.[key];if(!item)return '';const rarity=['gray','blue','gold','red'].includes(item.tier)?item.tier:'gray';return '<use class="gear-overlay-item gear-'+shape+' rarity-'+rarity+'" href="/assets/equipment-overlay.svg?v=gear-overlay-10#'+shape+'"></use>';}).join('');const weapon=gear?.hand?'<use class="gear-overlay-item gear-weapon rarity-'+(['gray','blue','gold','red'].includes(gear.hand.tier)?gear.hand.tier:'gray')+'" href="/assets/pixel-art.svg?v=race-body-11#weapon" x="17" y="63" width="48" height="48" transform="rotate(-53 25 105)"></use>':'';return '<svg class="character-illustration '+cls+'" viewBox="0 0 128 128" role="img" aria-label="Minh họa '+id+'"><use href="/assets/pixel-art.svg?v=race-body-10#'+id+'"></use>'+overlays+weapon+'</svg>'}

function pixelArt(id,cls=''){return '<svg class="action-illustration '+cls+'" viewBox="0 0 64 64" aria-hidden="true"><use href="/assets/pixel-art.svg?v=race-body-10#'+id+'"></use></svg>'}
const lockChains='<svg class="lock-chain-overlay" viewBox="0 0 128 128" preserveAspectRatio="none" aria-hidden="true"><path class="chain-shadow" d="M8 7 C25 25 35 39 64 64 S103 103 120 121 M120 7 C102 25 90 42 64 64 S24 103 8 121"/><path class="chain-links" d="M8 7 C25 25 35 39 64 64 S103 103 120 121 M120 7 C102 25 90 42 64 64 S24 103 8 121"/></svg>';
function fighter(p){
 const c=p.character;
 if(p.isDummy&&c){
  const hpPct=Math.max(0,c.hp/c.maxHp*100);
  const dummyArt=`<svg class="race-sprite dummy-sprite" viewBox="0 0 128 128" role="img" aria-label="Bù nhìn với gương mặt vô tri">
   <g stroke="#4b3826" stroke-linecap="round" stroke-linejoin="round">
    <path d="M64 17V123" stroke="#6c482b" stroke-width="6"/>
    <path d="M22 57L106 57" stroke="#6c482b" stroke-width="5"/>
    <path d="M64 91L42 119M64 91L86 119" fill="none" stroke="#8a6037" stroke-width="5"/>
    <path d="M28 53L15 45M100 53L113 45M38 60L23 77M90 60L105 77" fill="none" stroke="#c3a36a" stroke-width="4"/>
    <path d="M39 59Q64 50 89 59L85 95Q64 105 43 95Z" fill="#b99a61" stroke-width="3"/>
    <path d="M43 67L85 67M45 77L83 77M47 88L81 88" fill="none" stroke="#8d7048" stroke-width="1.8" stroke-dasharray="3 4"/>
    <path d="M43 28Q64 16 85 28L88 51Q64 62 40 51Z" fill="#d0b477" stroke-width="3"/>
    <path d="M34 31Q64 8 94 31L104 37Q64 44 24 37Z" fill="#a9844d" stroke-width="3"/>
    <path d="M45 31L34 24M53 26L47 16M75 26L82 15M84 32L96 24M39 43L30 49M89 43L98 49" fill="none" stroke="#d6bd83" stroke-width="3"/>
    <circle cx="54" cy="40" r="2.3" fill="#342c23" stroke="none"/><circle cx="74" cy="40" r="2.3" fill="#342c23" stroke="none"/>
    <path d="M56 49H72" stroke="#342c23" stroke-width="2.5"/>
    <path d="M44 62L36 58M84 62L92 58M48 97L39 106M80 97L89 106" fill="none" stroke="#e0c58b" stroke-width="3"/>
    <path d="M57 58L64 63L71 58" fill="none" stroke="#745438" stroke-width="2"/>
   </g></svg>`;
  return `<div class="fighter character-card dummy-fighter ${c.hp<=0?'dead':''} ${p.locked&&lockedVisualPlayers.has(p.id)?'chains-active':''}" data-player-id="${p.id}"><div class="character-art">${dummyArt}<span class="battle-shield" aria-hidden="true"></span><span class="battle-slash" aria-hidden="true"></span><span class="battle-sparks" aria-hidden="true"></span>${lockChains}</div><div class="fighter-info-panel"><div class="fighter-name">${esc(c.name||"Bù nhìn")}</div><div class="fighter-hp-panel"><div class="fighter-hp-label">HP <b>${c.hp}/${c.maxHp}</b></div><div class="fighter-hp-track"><span style="width:${hpPct}%"></span></div></div><div class="fighter-stats-row"><div class="fighter-stat atk-stat"><span>ATK</span><b>${c.atk}</b></div><div class="fighter-stat spd-stat"><span>SPD</span><b>${c.spd}</b></div></div></div><div class="hp-track"><div class="hp-fill" style="width:${hpPct}%"></div></div><div class="hp-text"><span>${p.alive?'CÒN ĐỨNG':'ĐỔ GỤC'}</span></div></div>`;
 }
 if(!c)return `<div class="fighter"><div class="fighter-name">${esc(p.name)}</div><div class="muted">Chờ trận bắt đầu</div></div>`;
 const [race,icon,skill,desc]=RACE[c.race]||['?','✦','',''];
 const hpPct=Math.max(0,c.hp/c.maxHp*100);
 const gear=c.gear||{};
 const raceName=key=>RACE[key]?.[0]||key;
 const gearText=gear.helmet?`Mũ ${raceName(gear.helmet.race)} +${gear.helmet.tier} HP · Giáp ${raceName(gear.armor.race)} +${gear.armor.tier} HP<br>Giày ${raceName(gear.boots.race)} +${gear.boots.tier} SPD · Vũ khí ${raceName(gear.weapon.race)} +${gear.weapon.tier} ATK`:'';
 const counts={};Object.values(gear).forEach(item=>{counts[item.race]=(counts[item.race]||0)+1});
 const best=Object.values(counts).length?Math.max(...Object.values(counts)):0;
 const own=Object.values(gear).filter(item=>item.race===c.race).length;
 const bonuses=[];if(best>=3)bonuses.push('+1 ATK bộ');if(best>=4)bonuses.push('+1 SPD bộ');if(own>=3)bonuses.push(`${own>=4?'+3':'+2'} HP chủng tộc`);
 const bonusText=bonuses.length?`Hiệu ứng bộ: ${bonuses.join(' · ')}`:'Chưa kích hoạt hiệu ứng bộ';
 return `<div class="fighter character-card ${c.hp<=0?'dead':''} ${p.id===playerId?'self':''} ${p.locked&&lockedVisualPlayers.has(p.id)?'chains-active':''}" data-player-id="${p.id}"><div class="character-art">${characterArt(c.race,'race-sprite',hpPct,gear)}<span class="card-ribbon">${race}</span><span class="battle-shield" aria-hidden="true"></span><span class="battle-slash" aria-hidden="true"></span><span class="battle-sparks" aria-hidden="true"></span>${lockChains}</div><div class="fighter-top"><span class="race-icon">${icon}</span><span class="team-tag ${p.team===0?'a':'b'}">${p.team===0?'A':'B'}</span></div><div class="fighter-info-panel"><div class="fighter-name">${esc(c.name||"Chiến binh")}</div><div class="fighter-hp-panel"><div class="fighter-hp-label">HP <b>${c.hp}/${c.maxHp}</b></div><div class="fighter-hp-track"><span style="width:${hpPct}%"></span></div></div><div class="fighter-stats-row"><div class="fighter-stat atk-stat"><span>ATK</span><b>${c.atk}</b></div><div class="fighter-stat spd-stat"><span>SPD</span><b>${c.spd}</b></div></div></div><div class="muted fighter-owner">${esc(p.name)} ${p.id===playerId?'(bạn)':''}</div><div class="race-name ${p.locked?'locked-skill':''}" title="${esc(desc)}" data-skill-area>${race} · ${skill}</div><div class="hp-track"><div class="hp-fill" style="width:${hpPct}%"></div></div><div class="hp-text"><span>${p.alive?'CÒN SỐNG':'ĐÃ BỊ LOẠI'}</span><span>${p.surrendered?'ĐẦU HÀNG':p.submitted?'ĐÃ ÚP BÀI':''}</span></div><div class="gear-line">${gearText}</div><div class="gear-line">${bonusText}</div></div>`;
}
function renderHand(){const hand=privateData?.hand||[];const selectedIds=selected.map(x=>x.id);$('selectedCount').textContent=selected.length;$('handCards').innerHTML=hand.map((c,i)=>`<button class="action-card ${c.type} ${selectedIds.includes(c.id)?'selected':''}" data-card="${c.id}" title="${esc(CARD[c.type][3])}"><span class="card-no">${i+1}</span><div class="card-titlebar"><span class="card-type">${CARD[c.type][0]}</span><span class="card-name">${CARD[c.type][1]}</span></div><div class="action-art-frame">${pixelArt(c.type.toLowerCase(),'action-art')}</div><span class="card-series">FANTASY TACTICAL · 0.2</span></button>`).join('');document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>toggleCard(b.dataset.card));
 const slotsHtml=[0,1,2].map(i=>{const c=selected[i];return `<div class="plan-slot ${c?'filled':''}"><span>${i+1}</span>${c?`<b>${c.type}</b><span>${CARD[c.type][1]}</span>`:'Chọn lá thứ '+(i+1)}</div>`}).join('');$('planSlots').innerHTML=slotsHtml;const mobileSlots=$('mobilePlanSlots');if(mobileSlots)mobileSlots.innerHTML=slotsHtml;
 renderHealItems(state.players.find(p=>p.id===playerId));
 renderTargets();renderSupport();const blocked=selected.length!==3||!validateTargets()||!validateSupport();$('submitPlanBtn').disabled=blocked;$('planStatus').textContent=selected.length!==3?`Đã chọn ${selected.length}/3 lá.`:!validateTargets()?'Chọn mục tiêu cho các lá bài trước khi phát động.':!validateSupport()?'Chọn mục tiêu cho lá hỗ trợ trước khi phát động.':'Đã sẵn sàng. Nhấn Phát động tấn công để thi triển 3 vị trí bài.';}
function toggleCard(cid){const c=privateData.hand.find(x=>x.id===cid);if(!c)return;const i=selected.findIndex(x=>x.id===cid);if(i>=0){selected.splice(i,1);delete targets[cid];delete fallbacks[cid]}else if(selected.length<3){selected.push(c);if(supportDraft?.cardId===cid)supportDraft=null;}renderHand()}
function isSoloBattle(){return !!state?.practice||state?.mode==='1v1'}
function needsTarget(c){if(isSoloBattle())return false;return c.type==='ATK'||c.type==='LOCK'||(c.type==='SKILL'&&['demon','dragon'].includes(state.players.find(p=>p.id===playerId)?.character?.race))}
function opponents(player){return state.players.filter(p=>p.team!==player.team&&p.alive)}
function renderTargets(){if(isSoloBattle()){$('targetControls').innerHTML='';return;}const me=state.players.find(p=>p.id===playerId);const opponentsList=opponents(me);$('targetControls').innerHTML=selected.filter(needsTarget).map((c)=>{const primary=`<select data-target="${c.id}"><option value="">Chọn mục tiêu</option>${opponentsList.map(p=>`<option value="${p.id}" ${targets[c.id]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`;const backup=c.type==='ATK'?`<select data-fallback="${c.id}"><option value="">Mục tiêu dự phòng (tùy chọn)</option>${opponentsList.filter(p=>p.id!==targets[c.id]).map(p=>`<option value="${p.id}" ${fallbacks[c.id]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`:'';return `<div class="target-row"><span>${CARD[c.type][0]} · ${selected.indexOf(c)+1}</span><div>${primary}${backup}</div></div>`}).join('');document.querySelectorAll('[data-target]').forEach(el=>el.onchange=()=>{targets[el.dataset.target]=el.value;if(fallbacks[el.dataset.target]===el.value)delete fallbacks[el.dataset.target];renderTargets();$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport()});document.querySelectorAll('[data-fallback]').forEach(el=>el.onchange=()=>{fallbacks[el.dataset.fallback]=el.value;$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport()});}
function validateTargets(){return selected.every(c=>!needsTarget(c)||!!targets[c.id])}
function validateSupport(){
 if(isSoloBattle())return true;
 const me=state.players.find(p=>p.id===playerId),allies=state.players.filter(p=>p.team===me.team&&p.id!==me.id&&p.alive);
 if(!allies.length)return true;
 if(!supportDraft?.to||!supportDraft.cardId)return false;
 const card=privateData?.hand.find(x=>x.id===supportDraft.cardId);if(!card)return false;
 const race=me?.character?.race;const needs=['ATK','LOCK'].includes(card.type)||(card.type==='SKILL'&&['demon','dragon'].includes(race));
 return !needs||!!supportDraft.target;
}
function renderSupport(){
 if(isSoloBattle()){$('supportControls').innerHTML='';supportDraft=null;return;}
 const me=state.players.find(p=>p.id===playerId);
 if(!me){$('supportControls').innerHTML='';supportDraft=null;return;}
 const allies=state.players.filter(p=>p.team===me.team&&p.id!==me.id&&p.alive);
 const unused=(privateData?.hand||[]).filter(c=>!selected.some(x=>x.id===c.id));
 if(!allies.length||unused.length!==1){$('supportControls').innerHTML='';supportDraft=null;return;}
 const card=unused[0],current=supportDraft?.cardId===card.id?supportDraft:{cardId:card.id,to:allies[0].id,position:0,target:'',fallbackTarget:''};
 supportDraft=current;
 $('supportControls').innerHTML=`<h4>HỖ TRỢ ĐỒNG ĐỘI · LÁ THỨ 4</h4><p class="muted">Lá còn lại: <b>${CARD[card.type][0]} · ${CARD[card.type][1]}</b>. Chọn đồng đội nhận lá và vị trí thi triển.</p><div class="support-row"><select id="supportTo"><option value="">Chọn đồng đội</option>${allies.map(p=>`<option value="${p.id}" ${current.to===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select><select id="supportPos"><option value="0" ${current.position===0?'selected':''}>Vị trí 1</option><option value="1" ${current.position===1?'selected':''}>Vị trí 2</option><option value="2" ${current.position===2?'selected':''}>Vị trí 3</option></select></div><div id="supportTargetRow"></div><p class="muted">Mỗi người đều đặt lá thứ 4 vào một trong 3 vị trí của đồng đội. Nhiều đồng đội có thể hỗ trợ cùng một người và cùng một vị trí.</p>`;
 const toEl=$('supportTo'),posEl=$('supportPos');
 function update(){supportDraft={...supportDraft,to:toEl.value,position:Number(posEl.value)};renderSupportTarget();$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport();}
 toEl.onchange=update;posEl.onchange=update;renderSupportTarget();
}
function renderSupportTarget(){
 const row=$('supportTargetRow');if(!row||!supportDraft)return;
 const card=privateData.hand.find(c=>c.id===supportDraft.cardId);const me=state.players.find(p=>p.id===playerId);const race=me?.character?.race;
 if(!card||!(['ATK','LOCK'].includes(card.type)||(card.type==='SKILL'&&['demon','dragon'].includes(race)))){row.innerHTML='';return;}
 const opp=opponents(me);row.innerHTML=`<div class="target-row"><span>Mục tiêu bài hỗ trợ</span><div><select id="supportTarget"><option value="">Chọn đối thủ</option>${opp.map(p=>`<option value="${p.id}" ${supportDraft.target===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>${card.type==='ATK'? `<select id="supportFallback"><option value="">Mục tiêu dự phòng (tùy chọn)</option>${opp.filter(p=>p.id!==supportDraft.target).map(p=>`<option value="${p.id}" ${supportDraft.fallbackTarget===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`:''}</div></div>`;
 $('supportTarget').onchange=e=>{supportDraft.target=e.target.value;if(supportDraft.fallbackTarget===supportDraft.target)supportDraft.fallbackTarget='';renderSupportTarget();$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport();};
 if($('supportFallback'))$('supportFallback').onchange=e=>{supportDraft.fallbackTarget=e.target.value;$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport();};
}
$('submitPlanBtn').onclick=async()=>{if(localPlanSubmitted)return;const extras=supportDraft?[{from:playerId,to:supportDraft.to,cardId:supportDraft.cardId,position:supportDraft.position,target:supportDraft.target,fallbackTarget:supportDraft.fallbackTarget}]:[];localPlanSubmitted=true;renderGame();try{await rpc('game:submit',{cards:selected.map(c=>c.id),targets:Object.fromEntries(selected.map((c,i)=>[i,targets[c.id]])),fallbackTargets:Object.fromEntries(selected.map((c,i)=>[i,fallbacks[c.id]])),extras,heals:selectedHeals});toast('Đã úp bài.')}catch(e){localPlanSubmitted=false;renderGame();toast(e.message)}};

/* In-game quick rules */
function setRulesOpen(open){
 if(open&&!$('mainMenuPanel')?.classList.contains('hidden'))setMainMenuOpen(false);
 const modal=$('rulesModal');if(!modal)return;
 modal.classList.toggle('hidden',!open);modal.setAttribute('aria-hidden',String(!open));
 document.body.classList.toggle('rules-open',open);
 if(open)$('closeRulesBtn')?.focus();
 else $('rulesBtn')?.focus();
}
$('soundToggle').onclick=()=>window.GameAudio?.toggle();
/* Independent audio volume settings */
function setSoundSettingsOpen(open){
 if(open&&!$('mainMenuPanel')?.classList.contains('hidden'))setMainMenuOpen(false);
 const modal=$('soundSettingsModal');if(!modal)return;
 modal.classList.toggle('hidden',!open);modal.setAttribute('aria-hidden',String(!open));
 document.body.classList.toggle('rules-open',open);
 if(open)$('closeSoundSettingsBtn')?.focus();else $('soundSettingsBtn')?.focus();
}
function updateAudioVolume(channel,value){
 const amount=Number(value),percent=channel==='master'?Math.round(amount):Math.round(amount);
 window.GameAudio?.setVolume(channel,amount/100);
 const output=$(channel+'VolumeValue');if(output)output.textContent=percent+'%';
}
['master','music','sfx'].forEach(channel=>{
 const slider=$(channel+'Volume');
 if(slider)slider.addEventListener('input',()=>updateAudioVolume(channel,slider.value));
});
$('soundSettingsBtn').onclick=()=>setSoundSettingsOpen(true);
$('closeSoundSettingsBtn').onclick=()=>setSoundSettingsOpen(false);
$('soundSettingsDoneBtn').onclick=()=>setSoundSettingsOpen(false);
$('soundSettingsModal').addEventListener('click',e=>{if(e.target===$('soundSettingsModal'))setSoundSettingsOpen(false)});

$('rulesBtn').onclick=()=>setRulesOpen(true);
$('closeRulesBtn').onclick=()=>setRulesOpen(false);
$('rulesDoneBtn').onclick=()=>setRulesOpen(false);
$('rulesModal').addEventListener('click',e=>{if(e.target===$('rulesModal'))setRulesOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('rulesModal').classList.contains('hidden'))setRulesOpen(false)});

/* Main navigation menu and six-race reference */
function setMainMenuOpen(open){
 const panel=$('mainMenuPanel'),backdrop=$('mainMenuBackdrop'),btn=$('mainMenuBtn');
 if(!panel||!backdrop||!btn)return;
 panel.classList.toggle('hidden',!open);backdrop.classList.toggle('hidden',!open);
 panel.setAttribute('aria-hidden',String(!open));btn.setAttribute('aria-expanded',String(open));
 btn.classList.toggle('active',open);document.body.classList.toggle('menu-open',open);
}
function renderRaceCatalog(){
 const root=$('raceCatalogGrid');if(!root)return;
 root.innerHTML=Object.entries(RACE).map(([key,info])=>`<article class="race-catalog-card race-${key}"><div class="race-catalog-art"><svg viewBox="0 0 128 128" role="img" aria-label="${esc(info[0])}"><use href="/assets/pixel-art.svg?v=race-body-10#${key}"></use></svg></div><div class="race-catalog-info"><div class="race-catalog-name">${esc(info[0])}</div><div class="race-catalog-skill">${esc(info[2])}</div><p>${esc(info[3])}</p></div></article>`).join('');
}
$('mainMenuBtn')?.addEventListener('click',()=>setMainMenuOpen($('mainMenuPanel').classList.contains('hidden')));
$('closeMainMenuBtn')?.addEventListener('click',()=>setMainMenuOpen(false));
$('mainMenuBackdrop')?.addEventListener('click',()=>setMainMenuOpen(false));
$('menuRacesBtn')?.addEventListener('click',()=>{const catalog=$('raceCatalog');const opening=catalog.classList.contains('hidden');catalog.classList.toggle('hidden',!opening);if(opening)renderRaceCatalog();$('menuRacesBtn').classList.toggle('active',opening)});

function renderEquipmentCatalog(){
 const root=$('equipmentCatalogGrid');if(!root)return;
 const bases=[['helmet','Mũ','+HP','Bảo vệ phần đầu, tăng khả năng sinh tồn.'],['armor','Giáp','+HP','Trang bị thân, bổ sung HP.'],['boots','Giày','+SPD','Tăng tốc độ hành động (SPD).'],['weapon','Vũ khí','+ATK','Tăng sức tấn công (ATK).']];
 const rarities=['gray','blue','gold','red'];
 root.innerHTML=bases.map(([id,name,stat,desc])=>rarities.map(rarity=>'<article class="race-catalog-card equipment-catalog-card rarity-'+rarity+'"><div class="equipment-catalog-art">'+pixelArt(id,'equipment-illustration')+'</div><div class="race-catalog-info"><div class="race-catalog-name">'+name+'</div><div class="race-catalog-skill">'+stat+'</div><p>'+desc+'</p></div></article>').join('')).join('');
}
$('menuEquipmentBtn')?.addEventListener('click',()=>{const catalog=$('equipmentCatalog');const opening=catalog.classList.contains('hidden');catalog.classList.toggle('hidden',!opening);if(opening)renderEquipmentCatalog();$('menuEquipmentBtn').classList.toggle('active',opening)});

document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('mainMenuPanel')?.classList.contains('hidden'))setMainMenuOpen(false)});
