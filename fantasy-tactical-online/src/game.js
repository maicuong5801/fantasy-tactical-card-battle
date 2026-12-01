const crypto = require('node:crypto');
const RACES = {
  human: { name:'Nhân tộc', skill:'Ý chí sinh tồn', desc:'Khi HP hiện tại ≤ 50% HP tối đa, hồi 1 HP.', icon:'♙' },
  elf: { name:'Tinh linh', skill:'Linh tiễn', desc:'Đòn ATK tiếp theo trong vòng bỏ qua DEF.', icon:'🏹' },
  dwarf: { name:'Người lùn', skill:'Thạch phản', desc:'Lần đầu nhận sát thương ATK trong vòng, phản 1 sát thương.', icon:'🛡' },
  orc: { name:'Orc', skill:'Cuồng nộ', desc:'Đòn ATK tiếp theo trong vòng +1 sát thương.', icon:'⚔' },
  demon: { name:'Ma tộc', skill:'Ma ấn', desc:'Chọn 1 đối thủ: mọi ATK của mục tiêu trong vòng -1 sát thương (tối thiểu 0).', icon:'☠' },
  dragon: { name:'Long tộc', skill:'Long uy', desc:'Chọn 1 đối thủ: SPD của mục tiêu giảm 1 trong vòng hiện tại.', icon:'🐉' }
};
const CARD_TYPES = ['ATK','ATK','ATK','ATK','ATK','DEF','DEF','DEF','SKILL','SKILL','LOCK','LOCK'];
const EQUIPMENT = { helmet:[1,2], armor:[1,2], boots:[1,2], weapon:[2,3] };
const TEAM_NAMES = ['A','B'];
const id = () => crypto.randomBytes(5).toString('hex');
const shuffle = a => { const b=[...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];} return b; };
const sample = a => a[Math.floor(Math.random()*a.length)];
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));

function cleanWarriorName(value){return String(value||'Chiến binh').trim().replace(/\s+/g,' ').slice(0,20)||'Chiến binh';}
function createRoom(socketId, name, mode='1v1', warriorName='Chiến binh', loadout=null) {
  if (!['1v1','2v2','3v3'].includes(mode)) throw new Error('Chế độ không hợp lệ.');
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return { code, mode, status:'lobby', hostSocketId:socketId, players:[{id:id(),socketId,name:String(name||'Người chơi').slice(0,20),warriorName:cleanWarriorName(warriorName),loadout,team:0,ready:false}], round:0, log:[], state:null };
}
function joinRoom(room, socketId, name, warriorName='Chiến binh', loadout=null) {
  const max = Number(room.mode[0])*2;
  if (room.status!=='lobby') throw new Error('Trận đấu đã bắt đầu.');
  if (room.players.length>=max) throw new Error('Phòng đã đủ người.');
  const p={id:id(),socketId,name:String(name||'Người chơi').slice(0,20),warriorName:cleanWarriorName(warriorName),loadout,team:room.players.length%2,ready:false};
  room.players.push(p); return p;
}
function setReady(room,socketId,ready){ const p=room.players.find(x=>x.socketId===socketId); if(!p)throw new Error('Không tìm thấy người chơi.');p.ready=ready; }
function sanitizeGearItem(item){
  if(!item||typeof item!=='object'||!['helmet','armor','boots','weapon'].includes(item.type))return null;
  return {id:String(item.id||''),type:item.type,name:String(item.name||item.type),tier:String(item.tier||'gray'),mainValue:clamp(Number(item.mainValue)||0,0,100),sword:!!item.sword,lines:(Array.isArray(item.lines)?item.lines:[]).filter(x=>x&&typeof x==='object').map(x=>({kind:x.kind==='debuff'?'debuff':'buff',code:String(x.code||''),name:String(x.name||''),desc:String(x.desc||''),value:Number(x.value)||0}))};
}
function makeCharacter(p){
  const input=p.loadout&&typeof p.loadout==='object'?p.loadout:{},race=RACES[input.race]?input.race:'human',source=input.equipped&&typeof input.equipped==='object'?input.equipped:{},gear={};
  for(const [slot,item] of Object.entries(source)){const clean=sanitizeGearItem(item);if(clean)gear[slot]=clean;}
  if(gear.offhand){const dual=Object.values(gear).some(item=>item.lines?.some(line=>line.kind==='buff'&&line.code==='dual'));if(!dual||['head','body','legs'].every(slot=>gear[slot]))delete gear.offhand;}
  const ch={name:cleanWarriorName(input.name||p.warriorName),race,gear,maxHp:10,hp:10,spd:2,atk:1,usedSkill:false,weaponDisabled:false,disabledGearSlots:[],effects:{elfPierce:false,orcBonus:false,demonTarget:null,dwarfReflected:false,dwarfActive:false,dragonSlow:false,guard:false,reflect:false,slowstrike:false,recoil:false,weak:false,dual:false,unarmed:false,equalize:false,poison:false,intimidated:false,tax:false,reflectUsed:false},effectTargets:{}};
  calculateCharacterStats(ch);return ch;
}
function gearLines(ch){return Object.values(ch.gear||{}).flatMap(item=>(Array.isArray(item.lines)?item.lines:[]).map(line=>({...line,gearType:item.type,item})));}
function calculateCharacterStats(ch,preserveHp=false){
  const previousHp=Number(ch.hp)||0;let hp=10,spd=2,atk=1;
  const gearEntries=Object.entries(ch.gear||{});
  const hasEquippedSword=gearEntries.some(([slot,item])=>item?.type==='weapon'&&item.sword&&!ch.weaponDisabled&&!ch.disabledGearSlots?.includes(slot));
  for(const item of Object.values(ch.gear||{})){
    if(!item||typeof item!=='object')continue;
    if(item.type==='helmet'||item.type==='armor')hp+=Number(item.mainValue)||0;
    if(item.type==='boots')spd+=Number(item.mainValue)||0;
    if(item.type==='weapon'&&!ch.weaponDisabled&&!ch.disabledGearSlots?.includes(Object.keys(ch.gear).find(slot=>ch.gear[slot]===item)))atk+=Number(item.mainValue)||0;
    for(const line of (Array.isArray(item.lines)?item.lines:[])){
      const slot=Object.keys(ch.gear).find(key=>ch.gear[key]===item);
      if(line.kind==='buff'&&line.code==='speed')spd+=2;
      if(line.kind==='buff'&&line.code==='health')hp+=5;
      if(line.kind==='buff'&&line.code==='sword'&&hasEquippedSword)atk+=1;
      if(line.kind==='buff'&&line.code==='unarmed')atk+=1;
      if(line.kind==='debuff'&&line.code==='limp')spd-=1;
      if(line.kind==='debuff'&&line.code==='confused')atk-=1;
      if(line.kind==='debuff'&&line.code==='gay'){hp-=1;atk-=1;spd+=1;}
      if(line.kind==='debuff'&&line.code==='overconfident'){hp+=4;spd-=1;atk-=1;}
      if(line.kind==='debuff'&&line.code==='unarmed')atk+=1;
    }
  }
  ch.maxHp=Math.max(1,hp);ch.hp=preserveHp?Math.min(previousHp,ch.maxHp):ch.maxHp;ch.spd=Math.max(0,spd);ch.atk=Math.max(1,atk);
}
function applyEquipmentEffects(room){
  const states=room.state.players;
  const enemies=id=>{const player=room.players.find(x=>x.id===id);return room.players.filter(x=>x.team!==player.team&&states[x.id]?.alive);};
  const chooseEnemy=id=>{const list=enemies(id);return list.length?sample(list).id:null;};
  for(const p of room.players){
    const ch=states[p.id].character,lines=gearLines(ch);
    if(lines.some(l=>l.kind==='debuff'&&l.code==='unarmed'))ch.weaponDisabled=true;
    if(lines.some(l=>l.kind==='buff'&&l.code==='unarmed'))ch.effects.unarmed=true;
  }
  for(const p of room.players){
    const ch=states[p.id].character;
    if(ch.effects.unarmed){
      const targetId=chooseEnemy(p.id);ch.effectTargets.unarmed=targetId;ch.weaponDisabled=true;
      if(targetId)states[targetId].character.weaponDisabled=true;
    }
  }
  for(const p of room.players){
    const ch=states[p.id].character;
    for(const line of gearLines(ch)){
      const slot=Object.keys(ch.gear).find(key=>ch.gear[key]===line.item);
      
      if(line.kind==='buff'&&line.code==='dual')ch.effects.dual=true;
      if(line.kind==='buff'&&line.code==='disarm')ch.effects.disarm=true;
    }
  }
  const disarmRequests=new Map();
  for(const p of room.players){
    const ch=states[p.id].character;
    if(!ch.effects.disarm)continue;
    const targetId=chooseEnemy(p.id);ch.effectTargets.disarm=targetId;
    const target=targetId&&states[targetId]?.character;
    const weapons=target?Object.entries(target.gear||{}).filter(([,item])=>item?.type==='weapon'):[];
    if(weapons.length>=2){
      if(!disarmRequests.has(targetId))disarmRequests.set(targetId,{targetId,sourceId:p.id});
    }else if(targetId){
      room.state.events.push(room.players.find(x=>x.id===p.id).name+' dùng “vl bạn ơi bỏ kiếm xuống”, nhưng mục tiêu không cầm hai vũ khí.');
    }
  }
  room.state.disarmChoices=[...disarmRequests.values()];
  if(room.state.disarmChoices.length){
    room.state.phase='disarm-choice';
    for(const request of room.state.disarmChoices){
      const source=room.players.find(x=>x.id===request.sourceId),target=room.players.find(x=>x.id===request.targetId);
      room.state.events.push(source.name+' kích hoạt “vl bạn ơi bỏ kiếm xuống” lên '+target.name+'. Mục tiêu phải tự chọn một vũ khí để bỏ.');
    }
  }
  for(const p of room.players){
    const ch=states[p.id].character;
    if(ch.gear?.offhand&&!ch.effects.dual)ch.disabledGearSlots=['offhand'];
    calculateCharacterStats(ch);
  }
  for(const p of room.players){
    const ch=states[p.id].character;
    for(const line of gearLines(ch)){
      const slot=Object.keys(ch.gear).find(key=>ch.gear[key]===line.item);
      
      if(line.kind==='buff'){
        if(line.code==='guard')ch.effects.guard=true;
        if(line.code==='reflect')ch.effects.reflect=true;
        if(line.code==='slowstrike')ch.effects.slowstrike=true;
        if(line.code==='recoil')ch.effects.recoil=true;
        if(line.code==='weak')ch.effects.weak=true;
        if(line.code==='equalize')ch.effects.equalize=true;
        if(line.code==='poison')ch.effects.poison=true;
      }else{
        if(line.code==='slowstrike')ch.effects.slowstrike=true;
        if(line.code==='tax')ch.effects.tax=true;
        if(line.code==='recoil')ch.effects.recoil=true;
        if(line.code==='intimidated')ch.effects.intimidated=true;
        if(line.code==='weak')ch.effects.weak=true;
      }
    }
  }
  for(const p of room.players){
    const ch=states[p.id].character;
    for(const code of ['equalize','poison','intimidated'])if(ch.effects[code])ch.effectTargets[code]=chooseEnemy(p.id);
  }
  for(const p of room.players){
    const ps=states[p.id],ch=ps.character,targetId=ch.effectTargets.equalize,target=targetId&&states[targetId]?.character;
    if(!ps.alive)continue;
    if(ch.effects.equalize&&target&&target.atk>ch.atk){ch.atk=target.atk;room.state.events.push(ch.name+' cân bằng ATK theo đối thủ.');}
    const poisonId=ch.effectTargets.poison,poisoned=poisonId&&states[poisonId];
    if(ch.effects.poison&&poisoned?.alive){const before=poisoned.character.hp,poisonDamage=Math.max(0,2-(poisoned.character.effects.guard?1:0));poisoned.character.hp=Math.max(0,before-poisonDamage);room.state.events.push(room.players.find(x=>x.id===p.id).name+' gây độc: '+room.players.find(x=>x.id===poisonId).name+' mất '+(before-poisoned.character.hp)+' HP.');if(poisoned.character.hp===0)poisoned.alive=false;}
    const fearId=ch.effectTargets.intimidated,fear=fearId&&states[fearId]?.character;
    if(ch.effects.intimidated&&fear&&fear.hp>ch.hp){const before=ch.hp;ch.hp=Math.max(0,before-(ch.effects.guard?0:1));room.state.events.push(ch.name+' bị áp đảo tinh thần và mất '+(before-ch.hp)+' HP.');if(ch.hp===0)ps.alive=false;}
  }
}
function createDeck(n){ return shuffle(Array.from({length:n*12},(_,i)=>({id:id(),type:CARD_TYPES[i%12]}))); }
function createTurnHand(){ return shuffle(['ATK','DEF','SKILL','LOCK'].map(type=>({id:id(),type}))); }
function createEquipmentDeck(n){
  const cards=[];
  // Reserve enough weapons in the same shared deck to cover every possible forced exchange
  // after all players have received their initial six cards.
  for(const type of Object.keys(EQUIPMENT)){
    const count=n*(type==='weapon'?7:3);
    for(let i=0;i<count;i++)cards.push({id:id(),type,race:sample(Object.keys(RACES)),tier:sample(EQUIPMENT[type])});
  }
  return shuffle(cards);
}
function directOpponent(room,playerId){
  const p=room.players.find(x=>x.id===playerId);if(!p)return null;
  const own=room.players.filter(x=>x.team===p.team), enemy=room.players.filter(x=>x.team!==p.team);
  return enemy[own.findIndex(x=>x.id===playerId)]||null;
}
function updateCharacterStats(character,items){
  const counts={};for(const item of items){counts[item.race]=(counts[item.race]||0)+1;}
  const best=Math.max(0,...Object.values(counts));
  const own=items.filter(item=>item.race===character.race).length;
  const hpItems=items.filter(x=>x.type==='helmet'||x.type==='armor').reduce((n,x)=>n+x.tier,0);
  const spdItems=items.filter(x=>x.type==='boots').reduce((n,x)=>n+x.tier,0);
  const weapon=items.find(x=>x.type==='weapon');
  character.maxHp=10+hpItems+(own>=4?3:own>=3?2:0);
  character.hp=character.maxHp;
  character.spd=2+spdItems+(best>=4?1:0);
  character.atk=Math.max(1,(weapon?.tier||0)+(best>=3?1:0));
}
function startGame(room,socketId){
  if(room.hostSocketId!==socketId)throw new Error('Chỉ chủ phòng được bắt đầu.');
  const max=Number(room.mode[0])*2;
  if(room.players.length!==max)throw new Error('Cần đủ '+max+' người chơi mới bắt đầu.');
  if(room.players.some(p=>!p.ready))throw new Error('Tất cả người chơi phải sẵn sàng.');
  const deck=[],players={};
  for(const p of room.players){players[p.id]={character:makeCharacter(p),hand:createTurnHand(),plan:null,alive:true,submitted:false,privatePeek:null,lockUsed:false,surrendered:false,healsUsed:0,outgoing:[]};}
  room.status='playing';room.round=1;room.state={players,deck,position:0,phase:'planning',winner:null,events:['Trận đấu bắt đầu. Nhân vật và trang bị đã được đồng bộ từ hồ sơ. Mỗi người nhận 4 lá: ATK, DEF, SKILL, LOCK.'],visuals:[]};
  applyEquipmentEffects(room);const aliveTeams=[0,1].map(team=>room.players.some(player=>player.team===team&&room.state.players[player.id].alive));if(!aliveTeams[0]||!aliveTeams[1]){room.state.phase='finished';room.state.winner=aliveTeams[0]?0:aliveTeams[1]?1:null;room.status='finished';room.state.events.push('Hiệu ứng trang bị đã kết thúc trận ngay khi bắt đầu.');}room.log.push('Trận đấu bắt đầu. Trang bị lấy trực tiếp từ phần Nhân vật.');
}
function advanceEquipmentPhase(room){
  const states=Object.values(room.state.players),s=room.state;
  if(s.phase==='equipment-exchange'&&states.every(x=>x.equipmentExchangeDone))s.phase='equipment-choose';
  if(s.phase==='equipment-choose'&&states.every(x=>x.equipmentChooseDone))s.phase='equipment-pick';
  if(s.phase==='equipment-pick'&&states.every(x=>x.equipmentPickDone)){
    for(const p of room.players){
      const ps=s.players[p.id],items=[...ps.equipmentSelected];
      if(ps.equipmentIncoming)items.push(ps.equipmentIncoming);
      const incoming=ps.equipmentIncoming;
      const weapons=items.filter(x=>x.type==='weapon');
      if(weapons.length>1){
        const keep=incoming?.type==='weapon'?incoming:weapons[0];
        ps.equipmentToArrange=items.filter(x=>x.type!=='weapon').concat(keep);
        s.events.push(`${p.name}: vũ khí đối thủ chọn được ưu tiên; vũ khí còn lại bị thay thế.`);
      }else ps.equipmentToArrange=items;
    }
    s.phase='equipment-arrange';
  }
  if(s.phase==='equipment-arrange'&&states.every(x=>x.equipmentArrangeDone)){
    s.phase='planning';s.events.push('Hoàn tất trang bị. Trận đấu bắt đầu!');
  }
}
function exchangeEquipment(room,socketId,discardIds){
  if(room.state.phase!=='equipment-exchange')throw new Error('Không ở giai đoạn đổi trang bị.');
  const p=room.players.find(x=>x.socketId===socketId),ps=p&&room.state.players[p.id];if(!ps)throw new Error('Không tìm thấy người chơi.');
  if(ps.equipmentExchangeDone)throw new Error('Bạn không cần đổi hoặc đã hoàn tất đổi trang bị.');
  if(!Array.isArray(discardIds)||discardIds.length!==2||new Set(discardIds).size!==2)throw new Error('Phải chọn đúng 2 lá để đổi.');
  if(discardIds.some(cid=>!ps.equipmentHand.some(x=>x.id===cid)))throw new Error('Lá trang bị không thuộc tay bạn.');
  ps.equipmentHand=ps.equipmentHand.filter(x=>!discardIds.includes(x.id));
  let weapon=room.state.equipmentDeck.findIndex(x=>x.type==='weapon');
  if(weapon<0){const extra={id:id(),type:'weapon',race:sample(Object.keys(RACES)),tier:sample(EQUIPMENT.weapon)};ps.equipmentHand.push(extra);}
  else ps.equipmentHand.push(room.state.equipmentDeck.splice(weapon,1)[0]);
  ps.equipmentExchangeDone=true;advanceEquipmentPhase(room);return true;
}
function chooseEquipment(room,socketId,cardIds){
  if(room.state.phase!=='equipment-choose')throw new Error('Chưa đến giai đoạn chọn 3 trang bị.');
  const p=room.players.find(x=>x.socketId===socketId),ps=p&&room.state.players[p.id];if(!ps)throw new Error('Không tìm thấy người chơi.');
  if(ps.equipmentChooseDone)throw new Error('Bạn đã chọn trang bị.');
  if(!Array.isArray(cardIds)||cardIds.length!==3||new Set(cardIds).size!==3)throw new Error('Phải chọn đúng 3 lá trang bị.');
  if(cardIds.some(cid=>!ps.equipmentHand.some(x=>x.id===cid)))throw new Error('Lá trang bị không thuộc tay bạn.');
  ps.equipmentSelected=cardIds.map(cid=>ps.equipmentHand.find(x=>x.id===cid));
  ps.equipmentRemaining=ps.equipmentHand.filter(x=>!cardIds.includes(x.id));
  ps.equipmentChooseDone=true;advanceEquipmentPhase(room);return true;
}
function pickOpponentEquipment(room,socketId,cardId){
  if(room.state.phase!=='equipment-pick')throw new Error('Chưa đến giai đoạn đối thủ chọn trang bị.');
  const p=room.players.find(x=>x.socketId===socketId),ps=p&&room.state.players[p.id];if(!ps)throw new Error('Không tìm thấy người chơi.');
  if(ps.equipmentPickDone)throw new Error('Bạn đã chọn trang bị cho đối thủ.');
  const target=directOpponent(room,p.id),targetState=target&&room.state.players[target.id];
  if(!targetState||!targetState.equipmentRemaining.some(x=>x.id===cardId))throw new Error('Lá này không nằm trong số trang bị đối thủ còn lại.');
  ps.equipmentPickDone=true;targetState.equipmentIncoming=targetState.equipmentRemaining.find(x=>x.id===cardId);
  advanceEquipmentPhase(room);return true;
}
function chooseDisarmWeapon(room,socketId,slot){
  if(room.status!=='playing'||room.state?.phase!=='disarm-choice')throw new Error('Không ở giai đoạn chọn vũ khí để bỏ.');
  const player=room.players.find(x=>x.socketId===socketId),ps=player&&room.state.players[player.id];
  if(!ps)throw new Error('Không tìm thấy người chơi.');
  const request=(room.state.disarmChoices||[]).find(x=>x.targetId===player.id);
  if(!request)throw new Error('Bạn không phải mục tiêu đang được yêu cầu bỏ vũ khí.');
  const weapons=Object.entries(ps.character.gear||{}).filter(([,item])=>item?.type==='weapon');
  if(weapons.length<2)throw new Error('Bạn không còn cầm hai vũ khí.');
  if(!weapons.some(([weaponSlot])=>weaponSlot===slot))throw new Error('Vũ khí được chọn không hợp lệ.');
  const removed=ps.character.gear[slot];
  delete ps.character.gear[slot];
  if(slot==='hand'&&ps.character.gear.offhand?.type==='weapon'){
    ps.character.gear.hand=ps.character.gear.offhand;
    delete ps.character.gear.offhand;
  }
  calculateCharacterStats(ps.character,true);
  room.state.disarmChoices=room.state.disarmChoices.filter(x=>x.targetId!==player.id);
  room.state.events.push(player.name+' tự chọn bỏ '+(removed.name||'một vũ khí')+'. Vũ khí còn lại tiếp tục có hiệu lực.');
  if(!room.state.disarmChoices.length){
    room.state.phase='planning';
    room.state.events.push('Hoàn tất hiệu ứng giải giới. Trận đấu bắt đầu!');
  }
  return true;
}
function arrangeEquipment(room,socketId,arrangement){
  if(room.state.phase!=='equipment-arrange')throw new Error('Chưa đến giai đoạn sắp xếp trang bị.');
  const p=room.players.find(x=>x.socketId===socketId),ps=p&&room.state.players[p.id];if(!ps)throw new Error('Không tìm thấy người chơi.');
  if(ps.equipmentArrangeDone)throw new Error('Bạn đã hoàn tất sắp xếp trang bị.');
  const slots=['head','body','legs','hand'];
  if(!arrangement||typeof arrangement!=='object'||Array.isArray(arrangement))throw new Error('Sơ đồ trang bị không hợp lệ.');
  const ids=slots.map(slot=>arrangement[slot]).filter(Boolean),items=ps.equipmentToArrange;
  if(ids.length!==items.length||new Set(ids).size!==ids.length||ids.some(cid=>!items.some(x=>x.id===cid)))throw new Error('Phải đặt toàn bộ trang bị vào các ô khác nhau.');
  const weapon=items.find(x=>x.type==='weapon');
  if(weapon&&arrangement.hand!==weapon.id)throw new Error('Vũ khí bắt buộc phải đặt ở ô tay.');
  const gear={};for(const slot of slots){const item=items.find(x=>x.id===arrangement[slot]);if(item)gear[slot]=item;}
  ps.character.gear=gear;updateCharacterStats(ps.character,Object.values(gear));
  ps.equipmentArrangeDone=true;advanceEquipmentPhase(room);return true;
}
function targetOk(room, actorId, targetId){ const a=room.players.find(p=>p.id===actorId),t=room.players.find(p=>p.id===targetId);return !!(a&&t&&a.team!==t.team&&room.state.players[targetId]?.alive); }
function submitPlan(room,socketId,{cards,targets={},fallbackTargets={},extras=[],heals=[]}){
  if(room.status!=='playing'||room.state.phase!=='planning')throw new Error('Không ở giai đoạn chọn bài.');
  const p=room.players.find(x=>x.socketId===socketId);if(!p)throw new Error('Không tìm thấy người chơi.');
  const ps=room.state.players[p.id];if(ps.surrendered)throw new Error('Bạn đã bỏ phiếu đầu hàng.');if(ps.submitted)throw new Error('Bạn đã xác nhận bài vòng này.');
  if(!Array.isArray(ps.hand)||ps.hand.length!==4||['ATK','DEF','SKILL','LOCK'].some(type=>ps.hand.filter(card=>card.type===type).length!==1))throw new Error('Bộ bài lượt không hợp lệ: cần đúng 1 ATK, 1 DEF, 1 SKILL và 1 LOCK.');
  if(!Array.isArray(cards)||cards.length!==3||new Set(cards).size!==3||cards.some(cid=>!ps.hand.some(card=>card.id===cid)))throw new Error('Phải chọn đúng 3 trong 4 lá bài của lượt này.');
  if(!Array.isArray(heals)||heals.length+(ps.healsUsed||0)>2)throw new Error('Bạn chỉ được dùng tối đa 2 bình hồi máu trong cả trận.');
  if(heals.length&&ps.character.hp>=ps.character.maxHp)throw new Error('HP đã đầy, không thể dùng bình hồi máu.');
  if(heals.some(h=>!['HEAL-1','HEAL-2'].includes(h.id)||!Number.isInteger(h.position)||h.position<0||h.position>2)||new Set(heals.map(h=>h.id)).size!==heals.length)throw new Error('Vị trí bình hồi máu không hợp lệ.');
  const autoTarget=room.mode==='1v1'?room.players.find(x=>x.team!==p.team&&room.state.players[x.id]?.alive)?.id||null:null;
  const selected=cards.map((cid,i)=>({card:ps.hand.find(c=>c.id===cid),target:targets[i]||autoTarget,fallbackTarget:fallbackTargets[i]||null,ownerId:p.id,position:i,extra:false}));
  for(const action of selected){
    if(action.card.type==='ATK'||action.card.type==='LOCK') { if(!targetOk(room,p.id,action.target))throw new Error('ATK/LOCK phải chọn một đối thủ còn sống.'); }
    if(action.card.type==='SKILL' && ['demon','dragon'].includes(ps.character.race) && !targetOk(room,p.id,action.target))throw new Error('Kỹ năng chủng tộc cần chọn một đối thủ còn sống.');
    if(action.fallbackTarget && (!targetOk(room,p.id,action.fallbackTarget)||action.fallbackTarget===action.target))throw new Error('Mục tiêu dự phòng không hợp lệ.');
  }
  if(!Array.isArray(extras))throw new Error('Dữ liệu bài hỗ trợ không hợp lệ.');
  const unused=ps.hand.filter(card=>!cards.includes(card.id));
  if(room.mode==='1v1'&&extras.length)throw new Error('Ở chế độ 1v1, lá thứ tư phải được bỏ.');
  const livingAllies=room.players.filter(x=>x.team===p.team&&x.id!==p.id&&room.state.players[x.id]?.alive&&!room.state.players[x.id]?.surrendered);
  if(room.mode!=='1v1'&&livingAllies.length>0&&extras.length!==1)throw new Error('Ở chế độ đội, bạn phải đặt lá thứ tư hỗ trợ một đồng đội.');
  if(room.mode!=='1v1'&&livingAllies.length===0&&extras.length!==0)throw new Error('Không còn đồng đội sống để nhận lá hỗ trợ.');
  if(extras.length>1)throw new Error('Mỗi người chỉ được đặt đúng 1 lá hỗ trợ mỗi lượt.');
  for(const ex of extras){
    const contributor=room.players.find(x=>x.id===ex.from), recipient=room.players.find(x=>x.id===ex.to);
    if(!contributor||!recipient||contributor.id!==p.id||contributor.team!==p.team||recipient.team!==p.team||contributor.id===recipient.id||!room.state.players[recipient.id]?.alive||room.state.players[recipient.id]?.surrendered)throw new Error('Bạn chỉ được đặt lá hỗ trợ cho một đồng đội còn sống.');
    if(unused.length!==1||unused[0].id!==ex.cardId)throw new Error('Lá hỗ trợ phải là lá thứ tư không được chọn trong 3 lá chính.');
    if(!Number.isInteger(ex.position)||ex.position<0||ex.position>2)throw new Error('Vị trí hỗ trợ không hợp lệ.');
    const supportType=unused[0].type;
    ex.target=ex.target||null;
    if(['ATK','LOCK'].includes(supportType) && !targetOk(room,contributor.id,ex.target))throw new Error('Lá ATK/LOCK hỗ trợ cần chọn mục tiêu đối thủ.');
    if(ex.fallbackTarget && (!targetOk(room,contributor.id,ex.fallbackTarget)||ex.fallbackTarget===ex.target))throw new Error('Mục tiêu dự phòng của bài hỗ trợ không hợp lệ.');
    if(supportType==='SKILL' && ['demon','dragon'].includes(ps.character.race) && !targetOk(room,contributor.id,ex.target))throw new Error('Kỹ năng hỗ trợ cần chọn mục tiêu đối thủ.');
  }
  for(const h of heals){selected[h.position].support ||= [];selected[h.position].support.push({card:{id:'heal-'+h.id,type:'HEAL'},target:null,fallbackTarget:null,ownerId:p.id,position:h.position,extra:false});}
  ps.plan={cards:selected,extras:extras.filter(x=>x.to===p.id)};ps.submitted=true;
  ps.outgoing=extras;
  if(Object.values(room.state.players).every(x=>x.submitted)){
    let allExtras=[]; for(const st of Object.values(room.state.players)) allExtras.push(...(st.outgoing||[]));
    for(const ex of allExtras){const recipient=room.state.players[ex.to], contributor=room.state.players[ex.from];const card=contributor.hand.find(c=>c.id===ex.cardId);if(!card)continue;recipient.plan.cards[ex.position].support ||= [];recipient.plan.cards[ex.position].support.push({card,target:ex.target,fallbackTarget:ex.fallbackTarget||null,ownerId:ex.from,position:ex.position,extra:true});}
    room.state.phase='resolving';room.state.position=0;resolveRound(room);
  }
}
function dealNext(room){
  const s=room.state;
  s.visuals=[];
  for(const p of room.players){
    const ps=s.players[p.id];
    ps.hand=[];
    ps.plan=null;
    ps.outgoing=[];
    ps.privatePeek=null;
    ps.lockUsed=false;
    ps.submitted=!!ps.surrendered;
  }
  for(const p of room.players){
    const ps=s.players[p.id];
    if(!ps.alive||ps.surrendered)continue;
    ps.character.usedSkill=false;
    ps.character.effects={...ps.character.effects,elfPierce:false,orcBonus:false,demonTarget:null,dwarfReflected:false,dwarfActive:false,dragonSlow:false};
    ps.hand=createTurnHand();
  }
  room.round++;s.position=0;s.phase='planning';s.events=['Mỗi người nhận 4 lá mới: ATK, DEF, SKILL và LOCK.'];
}
function resolveAttackTarget(room, action){
  const attacker=room.state.players[action.ownerId];
  if(action.target&&room.state.players[action.target]?.alive)return action.target;
  if(action.fallbackTarget&&room.state.players[action.fallbackTarget]?.alive)return action.fallbackTarget;
  return room.players.find(p=>p.team!==room.players.find(x=>x.id===action.ownerId)?.team&&room.state.players[p.id]?.alive)?.id||null;
}
function applyDamage(room,attackerId,targetId,amount,ignoreDef=false,damageType='ATK'){
  const s=room.state, target=s.players[targetId], attacker=s.players[attackerId];if(!target?.alive||amount<=0)return;
  const targetPlan=target.plan?.cards?.[s.position];
  if(Object.values(s.players).some(x=>x.character.effects.demonTarget===attackerId))amount=Math.max(0,amount-1);
  const defCards=(targetPlan?[targetPlan,...(targetPlan.support||[])]:[]).filter(x=>x.card.type==='DEF'&&room.state.players[x.ownerId]?.alive&&!room.state.players[x.ownerId]?.surrendered);
  if(damageType==='ATK'){
    const incomingAmount=amount;
    if(defCards.length&&!ignoreDef)amount=Math.floor(amount/2);
    if(target.character.effects.guard)amount=Math.max(0,amount-1);
    const lethal=amount>=target.character.hp&&amount>0;
    if(target.character.effects.reflect&&!target.character.effects.reflectUsed&&lethal){
      target.character.effects.reflectUsed=true;target.character.hp=1;
      const reflected=Math.max(0,incomingAmount-(attacker.character.effects.guard?1:0));
      attacker.character.hp=Math.max(0,attacker.character.hp-reflected);
      if(attacker.character.hp===0)attacker.alive=false;
      s.events.push(target.character.name+' kích hoạt “Này thì đánh bố mày”: sống sót với 1 HP và phản lại '+reflected+' sát thương.');
    }else target.character.hp=Math.max(0,target.character.hp-amount);
  }else{
    if(amount<=0)return;
    target.character.hp=Math.max(0,target.character.hp-amount);
  }
  s.events.push(`${room.players.find(p=>p.id===attackerId)?.name||'Người chơi'} gây ${amount} sát thương cho ${room.players.find(p=>p.id===targetId)?.name||'đối thủ'}.`);
  if(damageType==='ATK'&&target.character.race==='dwarf'&&target.character.effects.dwarfActive&&!target.character.effects.dwarfReflected&&attacker.alive){
    target.character.effects.dwarfReflected=true;attacker.character.hp=Math.max(0,attacker.character.hp-1);s.events.push('Thạch phản kích hoạt và gây lại 1 sát thương.');
    if(attacker.character.hp===0){attacker.alive=false;s.events.push(`${room.players.find(p=>p.id===attackerId)?.name||'Người chơi'} bị loại.`);}
  }
  if(target.character.hp===0){target.alive=false;s.events.push(`${room.players.find(p=>p.id===targetId).name} bị loại.`);}
}
function cancelRemainingPlannedActions(room,playerId,position){
  for(const player of room.players){
    const plan=room.state.players[player.id]?.plan;
    if(!Array.isArray(plan?.cards))continue;
    for(let index=position+1;index<plan.cards.length;index++){
      const main=plan.cards[index];
      if(!main)continue;
      if((main.ownerId||player.id)===playerId)main.cancelled=true;
      for(const support of (Array.isArray(main.support)?main.support:[])){
        if(support.ownerId===playerId)support.cancelled=true;
      }
    }
  }
}

function applySimultaneousAttackGroup(room,group,pos,order){
  const s=room.state,hits=[],pendingDeaths=new Set(),logs=[];
  for(const a of group){
    const attacker=s.players[a.ownerId],targetId=resolveAttackTarget(room,a),target=s.players[targetId];
    if(!attacker?.alive||attacker.surrendered||!target?.alive||!targetId)continue;
    let amount=attacker.character.effects.weak?1:attacker.character.atk+(attacker.character.effects.orcBonus?1:0);
    const ignore=attacker.character.effects.elfPierce;attacker.character.effects.orcBonus=false;attacker.character.effects.elfPierce=false;
    if(Object.values(s.players).some(x=>x.character.effects.demonTarget===a.ownerId))amount=Math.max(0,amount-1);
    const incomingAmount=amount;
    const targetAction=target.plan?.cards?.[pos],hasDef=(targetAction?[targetAction,...(targetAction.support||[])]:[]).some(x=>x.card.type==='DEF'&&s.players[x.ownerId]?.alive&&!s.players[x.ownerId]?.surrendered);
    if(hasDef&&!ignore)amount=Math.floor(amount/2);
    if(target.character.effects.guard)amount=Math.max(0,amount-1);
    let actual=amount;
    const lethal=amount>0&&amount>=target.character.hp;
    if(target.character.effects.reflect&&!target.character.effects.reflectUsed&&lethal){
      actual=Math.max(0,target.character.hp-1);target.character.effects.reflectUsed=true;
      hits.push({attackerId:targetId,targetId:a.ownerId,amount:incomingAmount,type:'REFLECT'});
      logs.push(target.character.name+' kích hoạt “Này thì đánh bố mày”: sống sót với 1 HP và phản lại '+incomingAmount+' sát thương.');
    }
    hits.push({attackerId:a.ownerId,targetId,amount:actual,type:'ATK',blockedByDef:hasDef&&!ignore});
    logs.push(room.players.find(p=>p.id===a.ownerId).name+' gây '+actual+' sát thương cho '+room.players.find(p=>p.id===targetId).name+'.');
    if(target.character.race==='dwarf'&&target.character.effects.dwarfActive&&!target.character.effects.dwarfReflected){
      target.character.effects.dwarfReflected=true;
      hits.push({attackerId:targetId,targetId:a.ownerId,amount:1,type:'REFLECT'});logs.push('Thạch phản kích hoạt và gây lại 1 sát thương.');
    }
    if(attacker.character.effects.recoil){hits.push({attackerId:a.ownerId,targetId:a.ownerId,amount:1,type:'RECOIL'});logs.push(attacker.character.name+' chịu 1 sát thương phản lực khi tấn công.');}
  }
  for(const hit of hits){
    const ps=s.players[hit.targetId];if(!ps)continue;
    const before=ps.character.hp,damage=(hit.type==='REFLECT'||hit.type==='RECOIL')&&ps.character.effects.guard?Math.max(0,hit.amount-1):hit.amount;ps.character.hp=Math.max(0,before-damage);
    s.visuals.push({id:s.visuals.length,position:pos,order,playerId:hit.attackerId,targetId:hit.targetId,type:hit.type,damage,hpBefore:before,hpAfter:ps.character.hp,blockedByDef:!!hit.blockedByDef});
    if(ps.character.hp===0)pendingDeaths.add(hit.targetId);
  }
  for(const pid of pendingDeaths){s.players[pid].alive=false;cancelRemainingPlannedActions(room,pid,pos);logs.push(room.players.find(p=>p.id===pid).name+' bị loại; toàn bộ bài chưa thi triển đã bị hủy.');}
  s.events.push(...logs);
}

function resolveRound(room){
  const s=room.state;
  s.visuals=[];
  roundPositions: for(let pos=0;pos<3;pos++){
    s.position=pos;
    // Stage defensive shields before any attacks at this position are animated.
    for(const p of room.players){
      const ps=s.players[p.id],main=ps?.plan?.cards?.[pos];
      if(!ps?.alive||ps.surrendered||!main)continue;
      for(const action of [main,...(main.support||[])]){
        if(!action.cancelled&&action.card.type==='DEF'&&s.players[action.ownerId]?.alive&&!s.players[action.ownerId]?.surrendered){
          s.visuals.push({id:s.visuals.length,position:pos,order:-1,playerId:p.id,type:'DEF'});
        }
      }
    }
    const bundles=[],slowAttacks=[];
    for(const p of room.players){
      const ps=s.players[p.id];
      if(!ps.alive||ps.surrendered||!ps.plan)continue;
      const main=ps.plan.cards[pos];if(!main||main.cancelled)continue;
      const allActions=[main,...(main.support||[])].filter(a=>!a.cancelled);
      const delayed=allActions.filter(a=>a.card.type==='ATK'&&s.players[a.ownerId]?.character.effects.slowstrike);
      slowAttacks.push(...delayed);
      const actions=allActions.filter(a=>!delayed.includes(a));
      if(!actions.length)continue;
      const priority={LOCK:3,SKILL:2,HEAL:2,ATK:1,DEF:0};
      const initiative=Math.max(0,ps.character.spd-(ps.character.effects.dragonSlow?1:0));
      const rank=Math.max(...actions.map(a=>priority[a.card.type]||0));
      bundles.push({ownerId:p.id,initiative,rank,actions});
    }
    bundles.sort((a,b)=>b.initiative-a.initiative||b.rank-a.rank);
    const groups=[];
    for(const bundle of bundles){
      const last=groups[groups.length-1];
      if(last&&last[0].initiative===bundle.initiative&&last[0].rank===bundle.rank)last.push(bundle);
      else groups.push([bundle]);
    }
    let groupOrder=0;
    for(const group of groups){
      const order=groupOrder++;
      const actions=group.flatMap(bundle=>bundle.actions).filter(a=>!a.cancelled);
      if(!actions.length)continue;
      for(const action of actions){
        const actor=s.players[action.ownerId];
        if(!actor?.alive||actor.surrendered)continue;
        const type=action.card.type;
        const visual={id:s.visuals.length,position:pos,order,playerId:action.ownerId,type};
        if(type==='ATK')visual.targetId=resolveAttackTarget(room,action);
        if(type==='LOCK')visual.targetId=action.target||null;
        if(type==='SKILL'&&actor.lockedUntil===room.round)visual.blocked=true;
        if(type!=='ATK'&&type!=='HEAL'&&type!=='DEF')s.visuals.push(visual);
      }
      // Actions inside a teammate support bundle are simultaneous. Skills in the same bundle
      // are checked against locks already active before this group; locks from this group apply after.
      const skills=actions.filter(a=>a.card.type==='SKILL');
      for(const a of skills){
        const actor=s.players[a.ownerId];if(!actor?.alive||actor.surrendered)continue;
        if(actor.lockedUntil===room.round)continue;
        const ch=actor.character;if(ch.usedSkill)continue;ch.usedSkill=true;
        if(ch.race==='human'){if(ch.hp<=ch.maxHp/2)ch.hp=Math.min(ch.maxHp,ch.hp+1);}
        if(ch.race==='elf')ch.effects.elfPierce=true;
        if(ch.race==='dwarf')ch.effects.dwarfActive=true;
        if(ch.race==='orc')ch.effects.orcBonus=true;
        if(ch.race==='demon'&&a.target&&s.players[a.target]?.alive)ch.effects.demonTarget=a.target;
        if(ch.race==='dragon'&&a.target&&s.players[a.target]?.alive){s.players[a.target].character.effects.dragonSlow=true;s.events.push(room.players.find(p=>p.id===a.target)?.name+' bị Long uy giảm 1 SPD trong vòng này.');}
        s.events.push(`${room.players.find(p=>p.id===a.ownerId)?.name||'Người chơi'} kích hoạt ${RACES[ch.race].skill}.`);
      }
      const locks=actions.filter(a=>a.card.type==='LOCK');
      for(const a of locks){
        const actor=s.players[a.ownerId];if(!actor?.alive||actor.surrendered||actor.lockUsed)continue;actor.lockUsed=true;
        if(a.target&&s.players[a.target]?.alive){s.players[a.target].lockedUntil=room.round;s.events.push(`${room.players.find(p=>p.id===a.ownerId)?.name||'Người chơi'} khóa kỹ năng của ${room.players.find(p=>p.id===a.target)?.name||'đối thủ'}.`);}
      }
      const heals=actions.filter(a=>a.card.type==='HEAL');
      for(const a of heals){
        const actor=s.players[a.ownerId];if(!actor?.alive||actor.surrendered||(actor.healsUsed||0)>=2)continue;
        if(actor.character.hp>=actor.character.maxHp)continue;
        const before=actor.character.hp;actor.character.hp=Math.min(actor.character.maxHp,before+2);actor.healsUsed=(actor.healsUsed||0)+1;
        s.events.push(`${room.players.find(p=>p.id===a.ownerId)?.name||'Người chơi'} dùng bình hồi máu: +${actor.character.hp-before} HP.`);
        s.visuals.push({id:s.visuals.length,position:pos,order,playerId:a.ownerId,type:'HEAL',hpBefore:before,hpAfter:actor.character.hp,healsRemaining:2-actor.healsUsed});
      }
      const attacks=actions.filter(a=>a.card.type==='ATK');
      if(attacks.length)applySimultaneousAttackGroup(room,attacks,pos,order);
      const livingTeams=[0,1].map(team=>room.players.some(player=>player.team===team&&s.players[player.id]?.alive));
      if(!livingTeams[0]||!livingTeams[1])break roundPositions;
    }
    if(slowAttacks.length){applySimultaneousAttackGroup(room,slowAttacks,pos,groupOrder++);slowAttacks.length=0;}
  }
  for(const team of [0,1]){const living=room.players.filter(p=>p.team===team&&s.players[p.id].alive);if(living.length&&living.every(p=>s.players[p.id].surrendered)){for(const p of living){s.players[p.id].alive=false;s.players[p.id].character.hp=0;}s.events.push(`Đội ${team===0?'A':'B'} đầu hàng.`);}}
  const aliveTeams=[0,1].map(t=>room.players.some(p=>p.team===t&&s.players[p.id].alive));
  if(!aliveTeams[0]||!aliveTeams[1]){s.phase='finished';s.winner=aliveTeams[0]?0:aliveTeams[1]?1:null;room.status='finished';s.events.push(s.winner===null?'Hai đội cùng bị loại trong cùng thời điểm; luật Prototype 0.2 chưa quy định kết quả tình huống này.':`Đội ${TEAM_NAMES[s.winner]} chiến thắng.`);}
  else s.phase='round-end';
  room.log.push(...s.events); if(room.log.length>80)room.log=room.log.slice(-80);
}
function nextRound(room,socketId){
  const p=room.players.find(x=>x.socketId===socketId);if(!p||p.socketId!==room.hostSocketId)throw new Error('Chỉ chủ phòng được chuyển vòng.');
  if(room.state.phase!=='round-end')throw new Error('Vòng đấu chưa kết thúc.');dealNext(room);
}
function surrender(room,socketId){
  if(room.status!=='playing'||!room.state||room.state.phase==='finished')throw new Error('Không thể đầu hàng lúc này.');
  const player=room.players.find(p=>p.socketId===socketId);if(!player)throw new Error('Không tìm thấy người chơi.');
  const ps=room.state.players[player.id];if(!ps.alive)throw new Error('Người đã bị loại không thể đầu hàng.');
  ps.surrendered=true;ps.plan=null;ps.submitted=true;
  const remaining=room.players.filter(p=>p.team===player.team&&room.state.players[p.id].alive);
  if(remaining.every(p=>room.state.players[p.id].surrendered)){
    for(const p of remaining){room.state.players[p.id].alive=false;room.state.players[p.id].character.hp=0;}
    room.state.phase='finished';room.state.winner=1-player.team;room.status='finished';room.state.events.push(`Đội ${player.team===0?'A':'B'} đầu hàng. Đội ${player.team===0?'B':'A'} chiến thắng.`);
  } else room.state.events.push(`${player.name} đã bỏ phiếu đầu hàng. Các đồng đội còn sống cần xác nhận.`);
  if(room.state.phase==='planning'&&Object.values(room.state.players).every(x=>x.submitted))resolveRound(room);
}
function leaveRoom(room,socketId){
  const idx=room.players.findIndex(p=>p.socketId===socketId);if(idx<0)return;const [p]=room.players.splice(idx,1);
  if(room.status==='playing'&&room.state?.players[p.id]){room.state.players[p.id].alive=false;room.state.players[p.id].character.hp=0;room.state.players[p.id].submitted=true;}
  if(room.hostSocketId===socketId&&room.players.length)room.hostSocketId=room.players[0].socketId;
}
function publicState(room){
  const teamSupportUsed=[0,1].map(team=>room.players.filter(p=>p.team===team).flatMap(p=>room.state?.players[p.id]?.outgoing||[]).length);
  const equipmentProgress=null;
  return {code:room.code,mode:room.mode,practice:!!room.practice,teamSupportUsed,equipmentProgress,status:room.status,hostSocketId:room.hostSocketId,players:room.players.map(p=>{const ps=room.state?.players[p.id];return{id:p.id,name:p.name,team:p.team,isDummy:!!p.isDummy,ready:p.ready,alive:ps?.alive??true,taxDue:!!ps?.character?.effects?.tax,healsRemaining:Math.max(0,2-(ps?.healsUsed||0)),character:ps?{name:ps.character.name,race:ps.character.race,maxHp:ps.character.maxHp,hp:ps.character.hp,spd:Math.max(0,ps.character.spd-(ps.character.effects.dragonSlow?1:0)),baseSpd:ps.character.spd,atk:ps.character.atk,gear:Object.fromEntries(Object.entries(ps.character.gear||{}).map(([slot,item])=>[slot,{...item,disabled:item.type==='weapon'&&(ps.character.weaponDisabled||ps.character.disabledGearSlots?.includes(slot))}])),usedSkill:ps.character.usedSkill}:null,locked:!!ps&&ps.lockedUntil===room.round,submitted:ps?.submitted??false,surrendered:ps?.surrendered??false};}),round:room.round,phase:room.state?.phase||null,position:room.state?.position??null,winner:room.state?.winner??null,events:room.state?.events||[],visuals:room.state?.visuals||[],log:room.log};
}
function privateState(room,playerId){
  const ps=room.state?.players[playerId];if(!ps)return null;
  const opponent=directOpponent(room,playerId),opponentState=opponent&&room.state.players[opponent.id];
  const disarmChoice=(room.state.disarmChoices||[]).some(x=>x.targetId===playerId)?Object.entries(ps.character.gear||{}).filter(([,item])=>item?.type==='weapon').map(([slot,item])=>({slot,id:item.id,name:item.name||'Vũ khí',tier:item.tier||'gray',race:item.race||''})):null;
  return {hand:ps.hand.map(c=>({...c})),healsRemaining:Math.max(0,2-(ps.healsUsed||0)),plan:ps.plan?ps.plan.cards.map(a=>({card:a.card,target:a.target})):null,peek:ps.privatePeek,disarmChoice};
}
function replayGame(room,socketId){
  if(room.hostSocketId!==socketId)throw new Error('Chỉ chủ phòng được khởi tạo lượt chơi lại.');
  if(room.status!=='finished'||room.state?.phase!=='finished')throw new Error('Chỉ có thể chơi lại sau khi trận đấu kết thúc.');
  room.status='lobby';room.round=0;room.state=null;room.log=[];
  for(const player of room.players)player.ready=false;
  return true;
}
module.exports={RACES,createRoom,joinRoom,setReady,startGame,submitPlan,exchangeEquipment,chooseEquipment,pickOpponentEquipment,chooseDisarmWeapon,arrangeEquipment,nextRound,surrender,replayGame,publicState,privateState,leaveRoom,makeCharacter,createDeck,createEquipmentDeck};
