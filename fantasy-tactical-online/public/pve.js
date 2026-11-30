(()=>{
'use strict';
const $=id=>document.getElementById(id),socket=io();
let kind='dungeon',code=null,playerId=null,battle=null,players=[],selected=[],claimed=false,claimedReward=null,submitted=false,targets={},hostSocketId=null,lastVisualLogLength=0,lastBattleId=null;
const cards=[['ATK','Tấn công','🗡'],['DEF','Phòng thủ','🛡'],['SKILL','Kỹ năng','✦'],['LOCK','Khóa kỹ năng','⛓']];
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function open(kindValue){if(!socket.connected)socket.connect();kind=kindValue;code=null;playerId=null;battle=null;selected=[];targets={};submitted=false;claimed=false;claimedReward=null;$('combatScreen').classList.add('hidden');$('pveScreen').classList.remove('hidden');$('pveSetup').classList.remove('hidden');$('pveBattle').classList.add('hidden');$('pveTitle').textContent=kind==='dungeon'?'Hầm ngục':'Đánh Boss';$('pveSubtitle').textContent='Chơi đơn hoặc tạo phòng cùng đồng đội · Tối đa 3 người';$('pveFloor').disabled=kind!=='dungeon';}
$('openDungeonBtn')?.addEventListener('click',()=>open('dungeon'));
$('openBossBtn')?.addEventListener('click',()=>open('boss'));
$('pveBackBtn')?.addEventListener('click',()=>{$('pveScreen').classList.add('hidden');$('combatScreen').classList.remove('hidden')});
function rpc(event,payload){return new Promise((resolve,reject)=>socket.emit(event,payload,r=>r?.ok?resolve(r):reject(new Error(r?.error||'Lỗi máy chủ'))));}
function identity(){const l=window.FTCB_GET_BATTLE_LOADOUT?.()||{};return {name:$('pveName')?.value.trim()||window.FTCB_ACCOUNT_USERNAME||'Người chơi',warriorName:l.name||window.FTCB_WARRIOR_NAME||'Chiến binh',loadout:l};}
async function start(mode){try{const who=identity();const r=await rpc('pve:create',{kind,floor:Number($('pveFloor').value),...who});code=r.code;playerId=r.playerId;claimed=false;toast('Đã tạo chiến trường PvE. Mã phòng: '+code);}catch(e){toast(e.message)}}
$('pveSoloBtn').onclick=()=>start('solo');
$('pveCreateBtn').onclick=()=>start('party');
$('pveJoinBtn').onclick=async()=>{try{const r=await rpc('pve:join',{code:$('pveRoomCode').value.trim().toUpperCase(),...identity()});code=r.code;playerId=r.playerId;}catch(e){toast(e.message)}};
$('pveRoomCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,6));
socket.on('pve:state',data=>{if(playerId&&data.playerId!==playerId)return;code=data.code;kind=data.kind;if(lastBattleId!==data.battle.id){lastBattleId=data.battle.id;lastVisualLogLength=0;}battle=data.battle;playerId=data.playerId;players=data.players||[];submitted=!!data.submitted;hostSocketId=data.hostSocketId;render();});
function avatarMarkup(m){
 const gear=m.character.gear||{},race=safe(m.character.race||'human');
 const overlays=[['head','helmet'],['body','armor'],['legs','boots']].map(([slot,type])=>gear[slot]?'<use href="/assets/equipment-overlay.svg#'+type+'"></use>':'').join('');
 const weapon=gear.hand?'<use href="/assets/pixel-art.svg#weapon" x="17" y="63" width="48" height="48" transform="rotate(-53 25 105)"></use>':'';
 return '<svg viewBox="0 0 128 128" role="img" aria-label="'+safe(m.name)+'"><use href="/assets/pixel-art.svg#'+race+'"></use>'+overlays+weapon+'</svg>';
}
function render(){
 if(!battle)return;$('pveSetup').classList.add('hidden');$('pveBattle').classList.remove('hidden');
 $('pveRoomLabel').textContent=(kind==='dungeon'?'HẦM NGỤC · TẦNG '+battle.floor:'HỎA LONG TAM THỦ')+' · PHÒNG '+code;
 $('pveRoundLabel').textContent='VÒNG '+battle.round;
 $('pveEnemyGrid').innerHTML=battle.enemies.map(e=>'<article class="pve-enemy '+(e.kind==='elite'?'elite':'')+' '+(!e.alive?'defeated':'')+'" data-pve-enemy-id="'+safe(e.id)+'"><div class="pve-enemy-art">'+(e.kind==='boss'?'<img src="/assets/fire-dragon-three-heads.svg" alt="Hỏa Long Tam Thủ">':'<img src="/assets/scarecrow.svg" alt="Bù nhìn">')+'</div><b>'+safe(e.name)+'</b><small>HP '+e.hp+'/'+e.maxHp+' · SPD '+e.spd+' · ATK '+e.atk+'</small><div class="pve-hp"><span style="width:'+Math.max(0,e.hp/e.maxHp*100)+'%"></span></div>'+(e.kind==='boss'?'<small class="pve-phase">GIAI ĐOẠN '+e.phase+'</small>':'')+'</article>').join('');
 $('pvePartyGrid').innerHTML=battle.members.map(m=>'<article class="pve-member '+(!m.alive?'defeated':'')+'" data-pve-member-id="'+safe(m.id)+'"><svg viewBox="0 0 128 128"><use href="/assets/pixel-art.svg#'+safe(m.character.race||'human')+'"></use></svg><b>'+safe(m.name)+'</b><small>HP '+m.character.hp+'/'+m.character.maxHp+' · SPD '+m.character.spd+' · ATK '+m.character.atk+'</small><small>Gây '+m.damageDealt+' sát thương</small><div class="pve-hp"><span style="width:'+Math.max(0,m.character.hp/m.character.maxHp*100)+'%"></span></div></article>').join('');
 const finished=battle.status==='finished';$('pvePlanPanel').classList.toggle('hidden',finished);$('pveResultPanel').classList.toggle('hidden',!finished);
 if(finished){const mine=battle.reward?.players?.find(x=>x.playerId===playerId);$('pveResultTitle').textContent=battle.enemies.every(e=>!e.alive)?'CHIẾN THẮNG':'TRẬN ĐẤU KẾT THÚC';$('pveResultText').textContent=kind==='boss'?'Sát thương của bạn: '+(mine?.damage||0)+' · Vàng nhận được: '+(mine?.gold||0):battle.enemies.every(e=>!e.alive)?'Phần thưởng tầng '+battle.floor+': '+battle.reward?.gold+' vàng'+(battle.reward?.lootTier?' và 1 trang bị ngẫu nhiên':''):'Đội đã bị hạ gục. Không nhận thưởng tầng này.';$('pveClaimBtn').classList.toggle('hidden',(kind==='dungeon'&&!battle.enemies.every(e=>!e.alive))||claimed);$('pveNextFloorBtn').classList.toggle('hidden',kind!=='dungeon'||battle.floor>=5||!battle.enemies.every(e=>!e.alive)||!claimed||hostSocketId!==socket.id||(battle.reward?.claimed?.length||0)<players.length);$('pveExitBtn').classList.remove('hidden');}
 else{renderActions();}
 $('pveLog').innerHTML=(battle.log||[]).slice(-12).reverse().map(e=>'<div class="pve-log-line">'+safe(e.type+' · '+(e.damage??e.amount??''))+'</div>').join('');
 const visualEvents=(battle.log||[]).slice(lastVisualLogLength);lastVisualLogLength=(battle.log||[]).length;visualEvents.forEach(event=>{const target=event.target;const el=document.querySelector('[data-pve-enemy-id="'+target+'"]')||document.querySelector('[data-pve-member-id="'+target+'"]');if(el){el.classList.remove('pve-hit');void el.offsetWidth;el.classList.add('pve-hit');if(event.damage>0){const pop=document.createElement('span');pop.className='pve-damage-pop';pop.textContent='-'+event.damage;el.appendChild(pop);setTimeout(()=>pop.remove(),1000);}}});
}
function renderActions(){
 const living=battle.enemies.filter(e=>e.alive);
 $('pveActionCards').innerHTML=cards.map(([type,label,icon])=>'<button type="button" class="pve-action '+(selected.includes(type)?'selected':'')+'" data-pve-card="'+type+'" '+(submitted?'disabled':'')+'><span>'+icon+'</span><b>'+type+'</b><small>'+label+'</small></button>').join('');
 document.querySelectorAll('[data-pve-card]').forEach(btn=>btn.onclick=()=>{const t=btn.dataset.pveCard;if(selected.includes(t)){selected=selected.filter(x=>x!==t);delete targets[t];}else if(selected.length<3){selected.push(t);if(t==='ATK'&&living[0])targets[t]=living[0].id;}renderActions();});
 $('pveTargetControls').innerHTML=selected.filter(t=>t==='ATK').map((t,i)=>'<label class="pve-target-row">ATK '+(i+1)+'<select data-pve-target="'+t+'">'+living.map(e=>'<option value="'+safe(e.id)+'" '+((targets[t]||living[0]?.id)===e.id?'selected':'')+'>'+safe(e.name)+' · HP '+e.hp+'/'+e.maxHp+'</option>').join('')+'</select></label>').join('');
 document.querySelectorAll('[data-pve-target]').forEach(select=>select.onchange=()=>{targets[select.dataset.pveTarget]=select.value;});
 $('pvePlanStatus').textContent=submitted?'Đã xác nhận lượt. Đang chờ đồng đội...':'Đã chọn '+selected.length+'/3 lá · Thứ tự: '+selected.join(' → ');
 $('pveSubmitBtn').disabled=submitted||selected.length!==3;
}
$('pveSubmitBtn').onclick=async()=>{try{const target=battle.enemies.find(e=>e.alive)?.id;await rpc('pve:act',{actions:selected.map(type=>({type,targetId:targets[type]||target}))});selected=[];targets={};render();}catch(e){toast(e.message)}};
$('pveClaimBtn').onclick=async()=>{try{if(kind==='dungeon'&&battle.floor>=4&&!window.FTCB_PVE_INVENTORY_HAS_SPACE?.())throw new Error('Kho đồ đã đầy 10/10. Hãy dọn chỗ trước khi nhận trang bị.');const r=await rpc('pve:claim',{}),reward=r.reward||{};if(kind==='dungeon'&&(!Number.isFinite(Number(reward.gold))||Number(reward.gold)<=0))throw new Error('Dữ liệu vàng của phần thưởng không hợp lệ. Chưa ghi nhận nhận thưởng; hãy thử lại sau khi tải lại game.');const rewardId='PVE-'+battle.id+'-'+playerId;const granted=await window.FTCB_GRANT_PVE_REWARD?.(rewardId,reward.gold||0,reward.loot||null);if(!granted)throw new Error('Không thể cập nhật tài khoản.');claimed=true;claimedReward=reward;toast(granted.alreadyGranted?'Phần thưởng đã được cộng vào tài khoản trước đó.':'Đã nhận '+(reward.gold||0)+' vàng'+(reward.loot?' và trang bị '+reward.loot.name:''));render();}catch(e){toast(e.message)}};
$('pveNextFloorBtn').onclick=async()=>{try{claimed=false;selected=[];await rpc('pve:next-floor',{});render();}catch(e){toast(e.message)}};
$('pveExitBtn').onclick=()=>{socket.disconnect();$('pveScreen').classList.add('hidden');$('combatScreen').classList.remove('hidden');};
function toast(message){const el=$('toast');if(el){el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600);}else alert(message);}
})();