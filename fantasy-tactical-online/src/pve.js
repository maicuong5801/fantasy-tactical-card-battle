'use strict';

const crypto = require('node:crypto');
const uid = () => crypto.randomBytes(6).toString('hex');
const DUNGEON = {
  1:{normal:3,elite:0,gold:30},
  2:{normal:3,elite:0,gold:40},
  3:{normal:3,elite:0,gold:50},
  4:{normal:1,elite:2,gold:60,loot:'gold'},
  5:{normal:0,elite:3,gold:80,loot:'red'}
};
const ENEMY = {
  normal:{name:'Bù nhìn',hp:10,atk:1,spd:2,skillChance:1/50,skill:'Khi HP dưới 50%, hồi 1 HP.'},
  elite:{name:'Bù nhìn tinh anh',hp:13,atk:2,spd:2,skillPattern:['ATK','ATK','SKILL'],skill:'Khi HP dưới 50%, hồi 1 HP.'},
  boss:{name:'Hỏa Long Tam Thủ',hp:200,atk:4,spd:2,skill:'Phun lửa: gây 5 sát thương diện rộng.'}
};
function makeEnemy(kind,index=0){
 const base=ENEMY[kind];if(!base)throw new Error('Loại quái không hợp lệ.');
 return {id:uid(),kind,name:base.name+(kind==='normal'?' '+(index+1):''),hp:base.hp,maxHp:base.hp,atk:base.atk,spd:base.spd,alive:true,skillCounter:0,atkSinceSkill:0,visual:'scarecrow'};
}
function createDungeonFloor(floor){
 const cfg=DUNGEON[Number(floor)];if(!cfg)throw new Error('Hầm ngục chỉ có 5 tầng.');
 const enemies=[];
 for(let i=0;i<cfg.normal;i++)enemies.push(makeEnemy('normal',i));
 for(let i=0;i<cfg.elite;i++)enemies.push(makeEnemy('elite',i));
 return {floor:Number(floor),enemies,goldReward:cfg.gold,lootTier:cfg.loot||null,status:'active'};
}
function createBoss(){
 return {id:uid(),kind:'boss',name:ENEMY.boss.name,hp:200,maxHp:200,atk:4,spd:2,alive:true,phase:1,atkSinceSkill:0,skillCycle:0,actions:2,visual:'fire-dragon-three-heads'};
}
function bossPhase(boss){
 const pct=boss.hp/boss.maxHp;
 return pct<=.2?3:pct<=.5?2:1;
}
function bossActions(boss){
 const phase=bossPhase(boss);
 if(phase!==boss.phase){
   if(phase===2)boss.phase2Cycle=(boss.atkSinceSkill||0)%3;
   boss.phase=phase;
 }
 if(phase===3)return ['SKILL','SKILL'];
 if(phase===2){
   const step=boss.phase2Cycle||0;
   boss.phase2Cycle=(step+1)%3;
   if(step===2)return ['SKILL','SKILL'];
   return ['ATK','SKILL'];
 }
 const actions=[];
 for(let i=0;i<2;i++){
   if((boss.atkSinceSkill||0)>=2){actions.push('SKILL');boss.atkSinceSkill=0;}
   else{actions.push('ATK');boss.atkSinceSkill=(boss.atkSinceSkill||0)+1;}
 }
 return actions;
}
function enemyActions(enemy){
 if(enemy.kind==='normal'){
   const skill=Math.random()<1/50;
   return skill?['SKILL','ATK','ATK']:['ATK','ATK','ATK'];
 }
 if(enemy.kind==='elite'){
   enemy.skillCounter=(enemy.skillCounter||0)+1;
   return ['ATK','ATK','SKILL'];
 }
 return bossActions(enemy);
}
function enemySkill(enemy){
 if(enemy.kind==='boss')return {type:'AOE',damage:5,name:'Phun lửa'};
 if(enemy.hp<enemy.maxHp/2){enemy.hp=Math.min(enemy.maxHp,enemy.hp+1);return {type:'HEAL',amount:1,name:'Hồi phục'};}
 return {type:'NONE',amount:0};
}
function createPveMember(p){
 const source=p.character||{},character={...source,hp:Number(source.hp??10),maxHp:Number(source.maxHp??10),atk:Number(source.atk??1),spd:Number(source.spd??2),race:source.race||'human'};
 const gear=Object.values(character.gear||{}),lines=gear.flatMap(g=>Array.isArray(g?.lines)?g.lines:[]);
 const has=(kind,code)=>lines.some(line=>line.kind===kind&&line.code===code),hasEither=code=>has('buff',code)||has('debuff',code);
 character.effects={...(source.effects||{}),guard:has('buff','guard'),reflect:has('buff','reflect'),reflectUsed:false,recoil:hasEither('recoil'),weak:hasEither('weak'),slowstrike:has('debuff','slowstrike'),tax:has('debuff','tax'),intimidated:has('debuff','intimidated'),equalize:has('buff','equalize'),poison:has('buff','poison'),disarm:has('buff','disarm'),unarmed:hasEither('unarmed')};
 if(character.effects.unarmed){character.weaponDisabled=true;const weapons=gear.filter(g=>g?.type==='weapon'),weaponValue=weapons.reduce((sum,g)=>sum+(Number(g.mainValue)||0),0),swordBonus=lines.some(line=>line.kind==='buff'&&line.code==='sword')&&weapons.some(g=>g.sword)?1:0;character.atk=Math.max(1,character.atk-weaponValue-swordBonus);}
 return {id:String(p.id||uid()),name:String(p.name||'Người chơi').slice(0,20),team:0,alive:character.hp>0,damageDealt:0,character};
}
function createBattle({kind='dungeon',floor=1,players=[]}={}){
 if(!Array.isArray(players)||players.length<1||players.length>3)throw new Error('Đội cần từ 1 đến 3 người chơi.');
 const enemies=kind==='boss'?[createBoss()]:createDungeonFloor(floor).enemies;
 const members=players.map(createPveMember),log=[];
 for(const member of members){
  const chooseTarget=()=>{const alive=enemies.filter(e=>e.alive);return alive.length?alive[Math.floor(Math.random()*alive.length)]:null;};
  const equalizeTarget=member.character.effects.equalize?chooseTarget():null;
  if(equalizeTarget&&equalizeTarget.atk>member.character.atk){const before=member.character.atk;member.character.atk=equalizeTarget.atk;log.push({type:'EFFECT',source:member.id,message:member.name+' cân bằng ATK theo '+equalizeTarget.name+': '+before+' → '+member.character.atk+'.'});}
  const poisonTarget=member.character.effects.poison?chooseTarget():null;
  if(poisonTarget){const before=poisonTarget.hp,poisonDamage=Math.max(0,2-(poisonTarget.guard?1:0));poisonTarget.hp=Math.max(0,poisonTarget.hp-poisonDamage);if(poisonTarget.hp===0)poisonTarget.alive=false;log.push({type:'EFFECT',source:member.id,message:member.name+' gây độc: '+poisonTarget.name+' mất '+(before-poisonTarget.hp)+' HP.'});}
  const fearTarget=member.character.effects.intimidated?chooseTarget():null;
  if(fearTarget&&fearTarget.hp>member.character.hp){const before=member.character.hp;member.character.hp=Math.max(0,before-(member.character.effects.guard?0:1));if(member.character.hp===0)member.alive=false;log.push({type:'EFFECT',source:fearTarget.id,message:member.name+' bị áp đảo tinh thần và mất '+(before-member.character.hp)+' HP.'});}
  if(member.character.effects.disarm)log.push({type:'EFFECT',source:member.id,message:'Hiệu ứng giải giới không có mục tiêu mang vũ khí trong trận PvE.'});
 }
 return {id:uid(),kind,floor:Number(floor),round:1,phase:'planning',members,enemies,turn:0,log,status:members.some(m=>m.alive)&&enemies.some(e=>e.alive)?'active':'finished',reward:null,createdAt:Date.now()};
}
function applyIncomingMemberDamage(battle,member,source,rawDamage,events,type='ATK',blockedByDef=false){
 const hpBefore=member.character.hp;
 let damage=Math.max(0,Number(rawDamage)||0);
 if(type==='ATK'&&member.defending)damage=Math.floor(damage/2);
 if(member.character.effects?.guard)damage=Math.max(0,damage-1);
 const lethal=damage>0&&damage>=hpBefore;
 const reflected=!!member.character.effects?.reflect&&!member.character.effects?.reflectUsed&&lethal;
 if(reflected){member.character.effects.reflectUsed=true;member.character.hp=1;}
 else member.character.hp=Math.max(0,hpBefore-damage);
 if(reflected&&source){const enemyBefore=source.hp,actual=Math.min(source.hp,rawDamage);source.hp=Math.max(0,source.hp-rawDamage);if(source.hp===0)source.alive=false;member.damageDealt+=actual;events.push({type:'REFLECT',source:member.id,target:source.id,damage:rawDamage,hpBefore:enemyBefore,hpAfter:source.hp});}
 events.push({type,source:source?.id||null,target:member.id,damage:reflected?Math.max(0,hpBefore-1):damage,hpBefore,hpAfter:member.character.hp,blockedByDef});
 if(member.character.hp===0)member.alive=false;
 return {damage,lethal,reflected};
}
function cancelRemainingMemberActions(plans,playerId,position){
 const plan=plans.find(p=>String(p.playerId)===String(playerId));
 if(!Array.isArray(plan?.actions))return;
 for(let index=position+1;index<plan.actions.length;index++)plan.actions[index].cancelled=true;
}
function resolveTurn(battle,plans){
 if(battle.status!=='active')throw new Error('Trận đã kết thúc.');
 if(!Array.isArray(plans)||plans.length!==battle.members.length)throw new Error('Thiếu lựa chọn của người chơi.');
 const events=[];
 for(const member of battle.members){
   if(!member.alive)continue;
   const plan=plans.find(p=>String(p.playerId)===member.id);
   if(!plan||!Array.isArray(plan.actions)||plan.actions.length!==3||new Set(plan.actions.map(x=>x.type)).size!==3||plan.actions.some(x=>!['ATK','DEF','SKILL','LOCK'].includes(x.type)))throw new Error('Mỗi người chơi phải chọn 3 trong 4 lá hiện có.');
 }
 const enemyPlans=new Map(battle.enemies.filter(e=>e.alive).map(e=>[e.id,enemyActions(e)]));
 for(let pos=0;pos<3;pos++){
   const deferredAttacks=[];
   const enemiesAtStart=battle.enemies.filter(e=>e.alive);
   for(const member of battle.members){
     if(battle.enemies.every(e=>!e.alive))break;
     if(!member.alive||member.character.hp<=0){member.alive=false;cancelRemainingMemberActions(plans,member.id,pos-1);continue;}
     const action=plans.find(p=>String(p.playerId)===member.id).actions[pos];
     if(action.cancelled)continue;
     if(action.type==='ATK'){
       if(member.character.effects?.slowstrike){deferredAttacks.push({member,action});continue;}
       const target=enemiesAtStart.find(e=>e.id===action.targetId&&e.alive)||enemiesAtStart.find(e=>e.alive);
       if(target){const dmg=member.character.effects?.weak?1:Math.max(1,member.character.atk+(member.atkBonus||0));member.atkBonus=0;const hpBefore=target.hp,actual=Math.min(target.hp,dmg);target.hp=Math.max(0,target.hp-dmg);member.damageDealt+=actual;events.push({type:'ATK',source:member.id,target:target.id,damage:actual,hpBefore,hpAfter:target.hp});if(target.hp===0)target.alive=false;if(member.character.effects?.recoil){const before=member.character.hp;member.character.hp=Math.max(0,before-1);events.push({type:'RECOIL',source:member.id,target:member.id,damage:before-member.character.hp,hpBefore:before,hpAfter:member.character.hp});if(member.character.hp===0){member.alive=false;cancelRemainingMemberActions(plans,member.id,pos);}}}
     }else if(action.type==='SKILL'){
       if(member.usedSkillThisRound)continue;member.usedSkillThisRound=true;
       if(member.character.race==='human'&&member.character.hp<=member.character.maxHp/2){const before=member.character.hp;member.character.hp=Math.min(member.character.maxHp,before+1);events.push({type:'HEAL',source:member.id,target:member.id,amount:member.character.hp-before,hpBefore:before,hpAfter:member.character.hp});}
       if(member.character.race==='orc')member.atkBonus=1;
       if(member.character.race==='dwarf')member.reflectReady=true;
       if(member.character.race==='demon')member.weakenEnemy=true;
       if(member.character.race==='dragon')member.slowEnemy=true;
       events.push({type:'SKILL',source:member.id});
     }else if(action.type==='DEF'){member.defending=true;events.push({type:'DEF',source:member.id});}
     else if(action.type==='LOCK'){battle.lockEnemySkill=(battle.lockEnemySkill||0)+1;events.push({type:'LOCK',source:member.id});}
   }
   for(const enemy of enemiesAtStart){
     if(battle.members.every(p=>!p.alive))break;
     if(!enemy.alive)continue;
     const action=enemyPlans.get(enemy.id)?.[pos];if(!action)continue;
     if(action==='ATK'){
       const targets=battle.members.filter(p=>p.alive);if(!targets.length)break;
       const target=targets[Math.floor(Math.random()*targets.length)];
       const incoming=Math.max(0,enemy.atk-(target.weakenEnemy?1:0)-(target.slowEnemy?1:0));
       applyIncomingMemberDamage(battle,target,enemy,incoming,events,'ATK',!!target.defending);
       if(target.character.hp===0)cancelRemainingMemberActions(plans,target.id,pos);
       if(target.reflectReady&&enemy.alive&&incoming>0){const before=enemy.hp,actual=Math.min(enemy.hp,1);enemy.hp=Math.max(0,enemy.hp-1);target.damageDealt+=actual;events.push({type:'REFLECT',source:target.id,target:enemy.id,damage:1,hpBefore:before,hpAfter:enemy.hp});if(enemy.hp===0)enemy.alive=false;target.reflectReady=false;}
     }else if(action==='SKILL'){
       if((battle.lockEnemySkill||0)>0){battle.lockEnemySkill--;events.push({type:'SKILL',source:enemy.id,blocked:true});continue;}
       const effect=enemySkill(enemy);
       if(effect.type==='HEAL'){events.push({type:'HEAL',source:enemy.id,target:enemy.id,amount:effect.amount,hpBefore:enemy.hp-effect.amount,hpAfter:enemy.hp});}
       if(effect.type==='AOE'){
         events.push({type:'SKILL',source:enemy.id});
         for(const target of battle.members.filter(p=>p.alive)){applyIncomingMemberDamage(battle,target,enemy,5,events,'AOE',false);if(target.character.hp===0)cancelRemainingMemberActions(plans,target.id,pos);}
       }
     }
     if(battle.members.every(p=>!p.alive))break;
   }
   for(const {member,action} of deferredAttacks){
     if(!member.alive||member.character.hp<=0)continue;
     const target=enemiesAtStart.find(e=>e.id===action.targetId&&e.alive)||enemiesAtStart.find(e=>e.alive);
     if(!target)continue;
     const dmg=member.character.effects?.weak?1:Math.max(1,member.character.atk+(member.atkBonus||0));member.atkBonus=0;
     const before=target.hp,actual=Math.min(target.hp,dmg);target.hp=Math.max(0,target.hp-dmg);member.damageDealt+=actual;
     events.push({type:'ATK',source:member.id,target:target.id,damage:actual,hpBefore:before,hpAfter:target.hp,delayed:true});
     if(target.hp===0)target.alive=false;
     if(member.character.effects?.recoil){const hpBefore=member.character.hp;member.character.hp=Math.max(0,hpBefore-1);events.push({type:'RECOIL',source:member.id,target:member.id,damage:hpBefore-member.character.hp,hpBefore,hpAfter:member.character.hp});if(member.character.hp===0){member.alive=false;cancelRemainingMemberActions(plans,member.id,pos);}}
   }
   for(const member of battle.members)member.defending=false;
   if(battle.enemies.every(e=>!e.alive)||battle.members.every(p=>!p.alive))break;
 }
 for(const m of battle.members){m.defending=false;m.usedSkillThisRound=false;m.weakenEnemy=false;m.slowEnemy=false;m.reflectReady=false;m.atkBonus=0;}
 battle.round++;battle.turn++;battle.log.push(...events);
 const allEnemiesDead=battle.enemies.every(e=>!e.alive),allPlayersDead=battle.members.every(p=>!p.alive);
 if(allEnemiesDead||allPlayersDead){
   battle.status='finished';battle.phase='finished';
   if(battle.kind==='boss'){
     const total=battle.members.reduce((sum,p)=>sum+p.damageDealt,0);
     const bossDefeated=allEnemiesDead;
     battle.reward={bossDefeated,players:battle.members.map(p=>({playerId:p.id,damage:p.damageDealt,gold:p.damageDealt,loot:bossDefeated?Array.from({length:3},()=>randomLoot('red')):[]})),totalDamage:total};
   }else{
     battle.reward={gold:allEnemiesDead?DUNGEON[battle.floor].gold:0,lootTier:allEnemiesDead?DUNGEON[battle.floor].loot||null:null};
   }
 }else battle.phase='planning';
 return {events,reward:battle.reward,status:battle.status};
}
const LOOT_BUFFS=[
 ['mày mạnh bằng tao không','Có thể cầm 2 vũ khí. Nếu dùng 2 vũ khí, phải bỏ trống một ô trang bị khác.','dual',0],
 ['mày nghĩ mày mạnh à','Mọi sát thương nhận vào giảm 1.','guard',0],
 ['đố anh bắt được em','SPD +2.','speed',2],
 ['này thì đánh bố mày','Khi nhận đòn chí mạng khiến HP về 0, sống sót với 1 HP và phản toàn bộ sát thương của đòn đó.','reflect',0],
 ['xem kiếm bố mày đây','Nếu vũ khí đang trang bị là kiếm, ATK +1.','sword',1],
 ['vl ông nhìn máu tôi này','HP +5.','health',5],
 ['vl bạn ơi bỏ kiếm xuống','Nếu đối thủ cầm 2 vũ khí, buộc họ bỏ một món do họ tự chọn.','disarm',0],
 ['đấm nhau kh con chos','Cả hai vũ khí bị vô hiệu hóa toàn bộ chỉ số và hiệu ứng; chủ sở hữu buff này được +1 ATK. Không xuất hiện trên vũ khí.','unarmed',1],
 ['bạn nghĩ tôi sợ bạn à','Nếu ATK đối thủ cao hơn, ATK của bạn tăng bằng đối thủ.','equalize',0],
 ['ngờ thế deo nào được','Đối thủ mất 2 HP.','poison',0]
];
const LOOT_DEBUFFS=[
 ['vl th què','SPD -1.','limp',-1],
 ['mù rồi bu nó ơi','Các đòn ATK luôn được xử lý sau đối thủ.','slowstrike',0],
 ['tôi bị ngoo','ATK -1.','confused',-1],
 ['ăn hại nhưng tự tin','HP +4, SPD -1, ATK -1.','overconfident',0],
 ['trắng dais','Thắng hoặc thua đều mất 10 vàng.','tax',0],
 ['ngoo vượt thời đại','ATK +1 nhưng không thể trang bị vũ khí.','unarmed',1],
 ['chắc deo gì m tày bằng t','Mỗi lần tấn công, bản thân cũng mất 1 HP.','recoil',0],
 ['ui to thế','Nếu HP đối thủ cao hơn bạn, bạn mất 1 HP.','intimidated',0],
 ['tu đi con ơi','Đòn tấn công chỉ gây 1 sát thương.','weak',0],
 ['GAY','HP -1, ATK -1, SPD +1.','gay',0]
];
function lootLine(kind,type){
 const pool=kind==='buff'?LOOT_BUFFS.filter(entry=>type!=='weapon'||entry[2]!=='unarmed'):LOOT_DEBUFFS;
 const entry=pool[Math.floor(Math.random()*pool.length)];
 return {kind,name:entry[0],desc:entry[1],code:entry[2],value:entry[3]};
}
function randomLoot(tier){
 const types=['helmet','armor','boots','weapon'],type=types[Math.floor(Math.random()*types.length)];
 const mainValue=tier==='red'?4:3;
 const lines=[lootLine('buff',type),lootLine(Math.random()<0.5?'buff':'debuff',type)];
 if(lines[0].name===lines[1].name)lines[1]=lootLine('debuff',type);
 const name=(tier==='red'?'Diễm Hồng':'Kim Sắc')+' '+({helmet:'Mũ',armor:'Giáp',boots:'Giày',weapon:'Vũ khí'}[type]);
 return {id:'PVE-'+uid(),type,tier,mainValue,name,mainStat:type==='boots'?'SPD':type==='weapon'?'ATK':'HP',tierName:tier==='red'?'Đỏ':'Vàng',price:tier==='red'?100:80,lines,sword:type==='weapon'};
}
function claimDungeonReward(battle,playerId){
 if(battle.kind!=='dungeon'||battle.status!=='finished'||battle.enemies.some(e=>e.alive))throw new Error('Chưa hoàn thành tầng hầm ngục.');
 const key=String(playerId||'');if(!battle.members.some(m=>m.id===key))throw new Error('Không tìm thấy người chơi.');
 battle.reward=battle.reward||{gold:DUNGEON[battle.floor].gold,lootTier:DUNGEON[battle.floor].loot||null,claimed:[]};
 battle.reward.claimed=Array.isArray(battle.reward.claimed)?battle.reward.claimed:[];
 const previous=battle.reward.claimed.find(x=>x.playerId===key);
 if(previous)return {gold:battle.reward.gold,loot:previous.loot||null,alreadyClaimed:true};
 const loot=battle.reward.lootTier?randomLoot(battle.reward.lootTier):null;
 battle.reward.claimed.push({playerId:key,loot});
 return {gold:battle.reward.gold,loot,alreadyClaimed:false};
}
function claimBossReward(battle,playerId){
 if(battle.kind!=='boss'||battle.status!=='finished')throw new Error('Boss chưa kết thúc trận.');
 const reward=battle.reward?.players?.find(x=>x.playerId===String(playerId));
 if(!reward)throw new Error('Không tìm thấy phần thưởng của người chơi.');
 battle.reward.claimed=battle.reward.claimed||[];
 if(battle.reward.claimed.includes(String(playerId)))return {...reward,alreadyClaimed:true};
 battle.reward.claimed.push(String(playerId));return {...reward,alreadyClaimed:false};
}
module.exports={DUNGEON,ENEMY,createDungeonFloor,createBoss,bossPhase,bossActions,enemyActions,createPveMember,createBattle,resolveTurn,randomLoot,claimDungeonReward,claimBossReward};
