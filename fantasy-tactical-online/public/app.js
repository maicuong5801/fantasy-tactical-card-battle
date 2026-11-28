const socket = io();
const $ = id => document.getElementById(id);
const RACE = {human:['Nhân tộc','♙','Ý chí sinh tồn','HP hiện tại ≤ 50% HP tối đa: hồi 1 HP.'],elf:['Tinh linh','🏹','Linh tiễn','Đòn ATK tiếp theo trong vòng bỏ qua DEF.'],dwarf:['Người lùn','🛡','Thạch phản','Sau khi kích hoạt, lần đầu nhận sát thương ATK trong vòng phản 1 sát thương.'],orc:['Orc','⚔','Cuồng nộ','Đòn ATK tiếp theo trong vòng +1 sát thương.'],demon:['Ma tộc','☠','Ma ấn','Chọn một đối thủ: mọi ATK của mục tiêu trong vòng -1 sát thương, tối thiểu 0.'],dragon:['Long tộc','🐉','Long nhãn','Chọn một đối thủ và bí mật xem một lá đã úp ở vị trí chưa kích hoạt.']};
const CARD = {ATK:['ATK','Tấn công','atk','Gây sát thương theo chỉ số ATK.'],DEF:['DEF','Phòng thủ','def','Giảm 50% sát thương ATK ở đúng vị trí này, làm tròn xuống.'],SKILL:['SKILL','Kỹ năng','skill','Kích hoạt kỹ năng chủng tộc; tối đa một lần mỗi vòng.'],LOCK:['LOCK','Khóa kỹ năng','lock','Khóa kỹ năng của một đối thủ trong vòng; mỗi người chỉ được khóa một mục tiêu mỗi vòng.']};
let currentMode='1v1', roomCode=null, playerId=null, state=null, privateData=null, selected=[], targets={}, fallbacks={}, supportDraft=null, toastTimer;
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function rpc(event,payload={}){return new Promise((resolve,reject)=>socket.emit(event,payload,result=>result?.ok?resolve(result):reject(new Error(result?.error||'Có lỗi xảy ra.'))))}
socket.on('connect',()=>{$('connectionDot').classList.add('online');$('connectionText').textContent='Đã kết nối'});
socket.on('disconnect',()=>{$('connectionDot').classList.remove('online');$('connectionText').textContent='Mất kết nối'});
let visualRound=0,visualIndex=0,visualQueue=Promise.resolve();
let lastSeenRound=null;
socket.on('state',data=>{
 const incoming=data.public;
 if(incoming&&lastSeenRound!==null&&incoming.round!==lastSeenRound){
  selected=[];targets={};fallbacks={};supportDraft=null;
 }
 if(incoming)lastSeenRound=incoming.round;
 state=incoming;privateData=data.private;render();queueBattleVisuals(state);
});
function showView(id){['homeView','lobbyView','gameView'].forEach(x=>$(x).classList.toggle('hidden',x!==id))}
function modeMax(mode){return Number(mode[0])*2}
document.querySelectorAll('.mode').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));btn.classList.add('active');currentMode=btn.dataset.mode}));
$('createBtn').onclick=async()=>{try{const r=await rpc('room:create',{name:$('createName').value,mode:currentMode});roomCode=r.code;playerId=r.playerId;showView('lobbyView');if(state)render()}catch(e){toast(e.message)}};
$('joinBtn').onclick=async()=>{try{const r=await rpc('room:join',{name:$('joinName').value,code:$('roomCode').value});roomCode=r.code;playerId=r.playerId;showView('lobbyView');if(state)render()}catch(e){toast(e.message)}};
$('roomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,6));
$('copyCodeBtn').onclick=()=>{navigator.clipboard?.writeText(roomCode||'').then(()=>toast('Đã sao chép mã phòng.')).catch(()=>toast('Mã phòng: '+roomCode))};
$('readyBtn').onclick=async()=>{try{const me=state?.players.find(p=>p.id===playerId);await rpc('room:ready',{ready:!me?.ready})}catch(e){toast(e.message)}};
$('startBtn').onclick=async()=>{try{await rpc('game:start')}catch(e){toast(e.message)}};
$('leaveLobbyBtn').onclick=()=>{location.reload()};$('leaveGameBtn').onclick=()=>{location.reload()};
$('backHomeBtn').onclick=()=>location.reload();
$('surrenderBtn').onclick=async()=>{const me=state?.players.find(p=>p.id===playerId);if(me?.surrendered)return toast('Bạn đã bỏ phiếu đầu hàng.');if(!confirm('Xác nhận bỏ phiếu đầu hàng? Tất cả đồng đội còn sống phải cùng đầu hàng để kết thúc trận.'))return;try{await rpc('game:surrender');toast('Đã ghi nhận phiếu đầu hàng.')}catch(e){toast(e.message)}};
$('nextRoundBtn').onclick=async()=>{try{selected=[];targets={};fallbacks={};supportDraft=null;await rpc('game:next')}catch(e){toast(e.message)}};
function queueBattleVisuals(nextState){
 if(!nextState||!Array.isArray(nextState.visuals))return;
 if(visualRound!==nextState.round){visualRound=nextState.round;visualIndex=0;}
 const pending=nextState.visuals.slice(visualIndex);visualIndex=nextState.visuals.length;
 const groups=[];
 for(const action of pending){let group=groups[groups.length-1];if(!group||group.position!==action.position||group.order!==action.order){group={position:action.position,order:action.order,actions:[]};groups.push(group)}group.actions.push(action)}
 for(const group of groups)visualQueue=visualQueue.then(()=>Promise.all(group.actions.map(playBattleVisual))).catch(()=>{});
}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
async function playBattleVisual(action){
 const source=document.querySelector("[data-player-id='"+action.playerId+"']");
 const target=action.targetId?document.querySelector("[data-player-id='"+action.targetId+"']"):null;
 if(!source)return;
 const pulse=async(el,cls,duration)=>{if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);await wait(duration);el.classList.remove(cls)};
 if(action.type==='ATK'&&target){
  const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();
  source.style.setProperty('--charge-x',(b.left+b.width/2-a.left-a.width/2)+'px');
  source.style.setProperty('--charge-y',(b.top+b.height/2-a.top-a.height/2)+'px');
  source.classList.remove('fx-charge');void source.offsetWidth;source.classList.add('fx-charge');
  await wait(420);await pulse(target,'fx-hit',360);source.classList.remove('fx-charge');
  source.style.removeProperty('--charge-x');source.style.removeProperty('--charge-y');return;
 }
 if(action.type==='DEF'){await pulse(source,'fx-shield',820);return}
 if(action.type==='SKILL'){if(action.blocked){await pulse(source,'fx-skill-blocked',780);return}await pulse(source,'fx-skill',850);return}
 if(action.type==='LOCK'){await pulse(source,'fx-lock-cast',850);if(target){const area=target.querySelector('[data-skill-area]');if(area)area.classList.add('locked-skill')}}
}

function render(){if(!state)return;roomCode=state.code;$('lobbyCode').textContent=state.code;$('lobbyMode').textContent=state.mode;$('lobbyCount').textContent=`${state.players.length} / ${modeMax(state.mode)}`;
 const lobby=state.status==='lobby';if(lobby)showView('lobbyView');else showView('gameView');
 if(lobby){$('playerList').innerHTML=state.players.map((p,i)=>`<div class="player-row"><div class="player-avatar">${i+1}</div><div class="player-name">${esc(p.name)} ${p.id===playerId?'<small>(bạn)</small>':''}</div><span class="team-tag ${p.team===0?'a':'b'}">ĐỘI ${p.team===0?'A':'B'}</span><span class="ready-tag ${p.ready?'yes':''}">${p.ready?'SẴN SÀNG':'CHƯA SẴN SÀNG'}</span></div>`).join('');const me=state.players.find(p=>p.id===playerId);$('readyBtn').textContent=me?.ready?'Hủy sẵn sàng':'Sẵn sàng';$('startBtn').classList.toggle('hidden',state.hostSocketId!==socket.id);$('lobbyHint').textContent=state.players.length<modeMax(state.mode)?`Đang chờ ${modeMax(state.mode)-state.players.length} người chơi nữa.`:'Đã đủ người. Tất cả cần sẵn sàng trước khi bắt đầu.';return;}
 renderGame();}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderGame(){const me=state.players.find(p=>p.id===playerId);$('gameRoomCode').textContent=state.code;$('roundTitle').textContent=state.phase==='finished'?'Trận đấu kết thúc':`Vòng ${state.round}`;$('phasePill').textContent=({planning:'CHỌN BÀI',resolving:'ĐANG GIẢI QUYẾT', 'round-end':'KẾT THÚC VÒNG',finished:'KẾT THÚC TRẬN'})[state.phase]||'TRẬN ĐẤU';const meForSurrender=state.players.find(p=>p.id===playerId);$('surrenderBtn').classList.toggle('hidden',state.phase==='finished'||!meForSurrender?.alive);$('surrenderBtn').disabled=!!meForSurrender?.surrendered;$('surrenderBtn').textContent=meForSurrender?.surrendered?'Đã bỏ phiếu':'Đầu hàng';
 const myTeam=me?.team??0, enemyTeam=1-myTeam;
 const topPlayers=state.players.filter(p=>p.team===enemyTeam), bottomPlayers=state.players.filter(p=>p.team===myTeam);
 $('teamTopLabel').textContent='ĐỘI '+(enemyTeam===0?'A':'B')+' · ĐỐI THỦ';
 $('teamBottomLabel').textContent='ĐỘI '+(myTeam===0?'A':'B')+' · ĐỘI CỦA BẠN';
 $('teamTopLabel').className='team-label '+(enemyTeam===0?'team-a-label':'team-b-label');
 $('teamBottomLabel').className='team-label '+(myTeam===0?'team-a-label':'team-b-label')+' team-own-label';
 $('teamTop').innerHTML=topPlayers.map(p=>fighter(p)).join('');
 $('teamBottom').innerHTML=bottomPlayers.map(p=>fighter(p)).join('');
 renderBattleSidebar(me);
 const planning=state.phase==='planning';$('planningPanel').classList.toggle('hidden',!planning);$('roundEndPanel').classList.toggle('hidden',state.phase!=='round-end');$('finishedPanel').classList.toggle('hidden',state.phase!=='finished');
 if(planning){if(me?.submitted){$('planStatus').textContent=me?.surrendered?'Bạn đã bỏ phiếu đầu hàng.':'Đã úp bài. Đang chờ đồng đội và đối thủ.';$('submitPlanBtn').disabled=true;$('handCards').innerHTML='<div class="muted">Bài đã được úp. Chờ các người chơi khác xác nhận.</div>';$('planSlots').innerHTML='';$('targetControls').innerHTML='';$('supportControls').innerHTML='';}else renderHand();}
 if(state.phase==='round-end'){$('roundEndTitle').textContent=`Vòng ${state.round} hoàn tất`;$('roundEndText').textContent='Các hành động đã được xử lý. Chủ phòng có thể bắt đầu vòng tiếp theo.';$('nextRoundBtn').classList.toggle('hidden',state.hostSocketId!==socket.id);}
 if(state.phase==='finished'){const winner=state.winner;$('winnerTitle').textContent=winner===null?'Kết quả chưa phân định':`ĐỘI ${winner===0?'A':'B'} CHIẾN THẮNG`;$('winnerText').textContent=winner===null?'Hai đội bị loại đồng thời. Prototype 0.2 chưa quy định cách phân xử tình huống này.':'Trận đấu đã kết thúc.';}
 if(privateData?.peek){const msg=`Long nhãn: đối thủ ${state.players.find(p=>p.id===privateData.peek.target)?.name||''} có lá chưa lật là ${privateData.peek.card}.`;if(!$('eventLog').innerText.includes(msg))$('eventLog').insertAdjacentHTML('afterbegin',`<div class="event latest">${esc(msg)}</div>`);}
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
function characterArt(id,cls='',hpPct=100){return '<svg class="character-illustration '+cls+'" viewBox="0 0 128 128" role="img" aria-label="Minh họa '+id+'"><use href="/assets/pixel-art.svg#'+id+'"></use>'+injuryArt(hpPct)+'</svg>'}
function injuryArt(hpPct){
 if(hpPct>=80)return '';
 const outline='#49302d';
 const nosebleed='<g stroke="'+outline+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M58 62Q55 64 56 67Q59 69 61 65" fill="#b72f38"/><path d="M69 63Q73 65 72 70Q75 76 70 82Q68 84 67 80L67 74Q64 70 69 63Z" fill="#c63842"/><path d="M69 70Q70 74 68 77" fill="none" stroke="#f08a83" stroke-width="1.5"/><path d="M55 67l-3 2m19-4l3 2" fill="none" stroke="#e47b73" stroke-width="1.4"/></g>';
 const swollenEye=hpPct<50?'<g stroke-linecap="round" stroke-linejoin="round"><path d="M65 49Q68 40 78 41Q89 42 91 51Q93 60 84 64Q75 68 68 61Q63 57 65 49Z" fill="#81516d" stroke="'+outline+'" stroke-width="2.5"/><path d="M68 49Q74 43 82 45Q89 47 88 54Q87 61 79 62Q70 62 67 56Z" fill="#bd7890" stroke="#684253" stroke-width="1.8"/><path d="M70 51Q75 46 82 48Q86 50 84 55Q81 60 74 57Z" fill="#fff0d8" stroke="#593d42" stroke-width="1.6"/><ellipse cx="78" cy="53" rx="2.5" ry="3.5" fill="#465568" stroke="#342b2b" stroke-width="1.2"/><circle cx="79" cy="51.5" r="1" fill="#fff9e9" stroke="none"/><path d="M66 48Q76 40 88 46M68 61Q78 67 88 59" fill="none" stroke="#e2a0a0" stroke-width="1.8"/><path d="M72 43l-2-3m15 4l3-3" fill="none" stroke="#81516d" stroke-width="2"/></g>':'';
 const chaoticBandage=hpPct<30?'<g stroke-linecap="round" stroke-linejoin="round"><path d="M35 36Q44 27 54 31Q66 25 77 31Q88 28 94 39L89 48Q78 42 68 46Q55 41 43 49L36 45Z" fill="#e9d9b5" stroke="'+outline+'" stroke-width="2.7"/><path d="M38 35Q49 43 59 31Q66 27 75 38Q83 45 92 35" fill="none" stroke="#fff0d2" stroke-width="7"/><path d="M38 35Q49 43 59 31Q66 27 75 38Q83 45 92 35" fill="none" stroke="#8e7963" stroke-width="1.5"/><path d="M43 29Q48 40 61 39Q75 36 84 47" fill="none" stroke="#d7c39d" stroke-width="6"/><path d="M43 29Q48 40 61 39Q75 36 84 47" fill="none" stroke="'+outline+'" stroke-width="1.5"/><path d="M38 43l-7 5 8 2m48-12l9-5-2 10" fill="#e9d9b5" stroke="'+outline+'" stroke-width="2.3"/><path d="M48 32l4 5m22 3l4 5" stroke="#a89579" stroke-width="1.4" fill="none"/></g>':'';
 return nosebleed+swollenEye+chaoticBandage;
}
function pixelArt(id,cls=''){return '<svg class="action-illustration '+cls+'" viewBox="0 0 64 64" aria-hidden="true"><use href="/assets/pixel-art.svg#'+id+'"></use></svg>'}
function fighter(p){
 const c=p.character;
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
 return `<div class="fighter character-card ${p.alive?'':'dead'} ${p.id===playerId?'self':''}" data-player-id="${p.id}"><div class="character-art">${characterArt(c.race,'race-sprite',hpPct)}<span class="card-ribbon">${race}</span></div><div class="fighter-top"><span class="race-icon">${icon}</span><span class="team-tag ${p.team===0?'a':'b'}">${p.team===0?'A':'B'}</span></div><div class="fighter-name">${esc(p.name)} ${p.id===playerId?'(bạn)':''}</div><div class="race-name ${p.locked?'locked-skill':''}" title="${esc(desc)}" data-skill-area>${race} · ${skill}</div><div class="stats"><span>HP <b>${c.hp}/${c.maxHp}</b></span><span>SPD <b>${c.spd}</b></span><span>ATK <b>${c.atk}</b></span></div><div class="hp-track"><div class="hp-fill" style="width:${hpPct}%"></div></div><div class="hp-text"><span>${p.alive?'CÒN SỐNG':'ĐÃ BỊ LOẠI'}</span><span>${p.surrendered?'ĐẦU HÀNG':p.submitted?'ĐÃ ÚP BÀI':''}</span></div><div class="gear-line">${gearText}</div><div class="gear-line">${bonusText}</div></div>`;
}
function renderHand(){const hand=privateData?.hand||[];const selectedIds=selected.map(x=>x.id);$('selectedCount').textContent=selected.length;$('handCards').innerHTML=hand.map((c,i)=>`<button class="action-card ${c.type} ${selectedIds.includes(c.id)?'selected':''}" data-card="${c.id}" title="${esc(CARD[c.type][3])}"><span class="card-no">${i+1}</span><div class="card-titlebar"><span class="card-type">${CARD[c.type][0]}</span><span class="card-name">${CARD[c.type][1]}</span></div><div class="action-art-frame">${pixelArt(c.type.toLowerCase(),'action-art')}</div><span class="card-series">FANTASY TACTICAL · 0.2</span></button>`).join('');document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>toggleCard(b.dataset.card));
 $('planSlots').innerHTML=[0,1,2].map(i=>{const c=selected[i];return `<div class="plan-slot ${c?'filled':''}"><span>${i+1}</span>${c?`<b>${c.type}</b><span>${CARD[c.type][1]}</span>`:'Chọn lá thứ '+(i+1)}</div>`}).join('');
 renderTargets();renderSupport();$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport();$('planStatus').textContent=selected.length===3?'Đã chọn đủ 3 lá. Kiểm tra mục tiêu trước khi úp bài.':`Đã chọn ${selected.length}/3 lá.`;}
function toggleCard(cid){const c=privateData.hand.find(x=>x.id===cid);if(!c)return;const i=selected.findIndex(x=>x.id===cid);if(i>=0){selected.splice(i,1);delete targets[cid];delete fallbacks[cid]}else if(selected.length<3){selected.push(c);if(supportDraft?.cardId===cid)supportDraft=null;}renderHand()}
function needsTarget(c){return c.type==='ATK'||c.type==='LOCK'||(c.type==='SKILL'&&['demon','dragon'].includes(state.players.find(p=>p.id===playerId)?.character?.race))}
function opponents(player){return state.players.filter(p=>p.team!==player.team&&p.alive)}
function renderTargets(){const me=state.players.find(p=>p.id===playerId);const opponentsList=opponents(me);$('targetControls').innerHTML=selected.filter(needsTarget).map((c)=>{const primary=`<select data-target="${c.id}"><option value="">Chọn mục tiêu</option>${opponentsList.map(p=>`<option value="${p.id}" ${targets[c.id]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`;const backup=c.type==='ATK'?`<select data-fallback="${c.id}"><option value="">Mục tiêu dự phòng (tùy chọn)</option>${opponentsList.filter(p=>p.id!==targets[c.id]).map(p=>`<option value="${p.id}" ${fallbacks[c.id]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`:'';return `<div class="target-row"><span>${CARD[c.type][0]} · ${selected.indexOf(c)+1}</span><div>${primary}${backup}</div></div>`}).join('');document.querySelectorAll('[data-target]').forEach(el=>el.onchange=()=>{targets[el.dataset.target]=el.value;if(fallbacks[el.dataset.target]===el.value)delete fallbacks[el.dataset.target];renderTargets();$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport()});document.querySelectorAll('[data-fallback]').forEach(el=>el.onchange=()=>{fallbacks[el.dataset.fallback]=el.value;$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport()});}
function validateTargets(){return selected.every(c=>!needsTarget(c)||!!targets[c.id])}
function validateSupport(){if(!supportDraft)return true;if(!supportDraft.to)return false;const c=privateData?.hand.find(x=>x.id===supportDraft.cardId);if(!c)return false;const race=state.players.find(p=>p.id===playerId)?.character?.race;const needs=['ATK','LOCK'].includes(c.type)||(c.type==='SKILL'&&['demon','dragon'].includes(race));return !needs||!!supportDraft.target}
function renderSupport(){const me=state.players.find(p=>p.id===playerId);const max=state.mode==='2v2'?1:state.mode==='3v3'?1:0;const allies=state.players.filter(p=>p.team===me.team&&p.id!==me.id&&p.alive);const unused=(privateData?.hand||[]).filter(c=>!selected.some(x=>x.id===c.id));if(!max||!allies.length){$('supportControls').innerHTML='';return;}const current=supportDraft;const can=unused.length>0;$('supportControls').innerHTML=`<h4>HỖ TRỢ ĐỒNG ĐỘI · TỐI ĐA 1 LÁ TỪ BẠN</h4><div class="support-row"><select id="supportCard"><option value="">Không đóng góp</option>${unused.map(c=>`<option value="${c.id}" ${current?.cardId===c.id?'selected':''}>${CARD[c.type][0]} · ${CARD[c.type][1]}</option>`).join('')}</select><select id="supportTo"><option value="">Đồng đội</option>${allies.map(p=>`<option value="${p.id}" ${current?.to===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select><select id="supportPos"><option value="0">Vị trí 1</option><option value="1" ${current?.position===1?'selected':''}>Vị trí 2</option><option value="2" ${current?.position===2?'selected':''}>Vị trí 3</option></select></div><div id="supportTargetRow"></div><p class="muted">Lá hỗ trợ được đặt cùng vị trí với hành động của đồng đội và kích hoạt đồng thời. Cả đội: 2v2 tối đa 1 lá, 3v3 tối đa 2 lá.</p>`;
 const cardEl=$('supportCard'),toEl=$('supportTo'),posEl=$('supportPos');function update(){const cid=cardEl.value;const previous=supportDraft;supportDraft=cid?{cardId:cid,to:toEl.value,position:Number(posEl.value),target:previous?.cardId===cid?previous.target:'',fallbackTarget:previous?.cardId===cid?previous.fallbackTarget:''}:null;renderSupportTarget();$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport()}cardEl.onchange=update;toEl.onchange=update;posEl.onchange=update;renderSupportTarget();}
function renderSupportTarget(){const row=$('supportTargetRow');if(!row||!supportDraft)return;const card=privateData.hand.find(c=>c.id===supportDraft.cardId);const me=state.players.find(p=>p.id===playerId);const race=me?.character?.race;if(!card||!(['ATK','LOCK'].includes(card.type)||(card.type==='SKILL'&&['demon','dragon'].includes(race)))){row.innerHTML='';return;}const opp=opponents(me);row.innerHTML=`<div class="target-row"><span>Mục tiêu bài hỗ trợ</span><div><select id="supportTarget"><option value="">Chọn đối thủ</option>${opp.map(p=>`<option value="${p.id}" ${supportDraft.target===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>${card.type==='ATK'?`<select id="supportFallback"><option value="">Mục tiêu dự phòng (tùy chọn)</option>${opp.filter(p=>p.id!==supportDraft.target).map(p=>`<option value="${p.id}" ${supportDraft.fallbackTarget===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`:''}</div></div>`;$('supportTarget').onchange=e=>{supportDraft.target=e.target.value;if(supportDraft.fallbackTarget===supportDraft.target)supportDraft.fallbackTarget='';renderSupportTarget();$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport()};if($('supportFallback'))$('supportFallback').onchange=e=>{supportDraft.fallbackTarget=e.target.value;$('submitPlanBtn').disabled=selected.length!==3||!validateTargets()||!validateSupport()};}
$('submitPlanBtn').onclick=async()=>{try{const extras=supportDraft?[{from:playerId,to:supportDraft.to,cardId:supportDraft.cardId,position:supportDraft.position,target:supportDraft.target,fallbackTarget:supportDraft.fallbackTarget}]:[];await rpc('game:submit',{cards:selected.map(c=>c.id),targets:Object.fromEntries(selected.map((c,i)=>[i,targets[c.id]])),fallbackTargets:Object.fromEntries(selected.map((c,i)=>[i,fallbacks[c.id]])),extras});$('planStatus').textContent='Đã úp bài.';toast('Đã úp bài.')}catch(e){toast(e.message)}};

/* In-game quick rules */
function setRulesOpen(open){
 const modal=$('rulesModal');if(!modal)return;
 modal.classList.toggle('hidden',!open);modal.setAttribute('aria-hidden',String(!open));
 document.body.classList.toggle('rules-open',open);
 if(open)$('closeRulesBtn')?.focus();
 else $('rulesBtn')?.focus();
}
$('rulesBtn').onclick=()=>setRulesOpen(true);
$('closeRulesBtn').onclick=()=>setRulesOpen(false);
$('rulesDoneBtn').onclick=()=>setRulesOpen(false);
$('rulesModal').addEventListener('click',e=>{if(e.target===$('rulesModal'))setRulesOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('rulesModal').classList.contains('hidden'))setRulesOpen(false)});
